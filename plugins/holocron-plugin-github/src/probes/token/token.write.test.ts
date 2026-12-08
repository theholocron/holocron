import type { ProbeRow } from "@theholocron/cli";
import { describe, expect, it } from "vitest";

import { tokenProbe } from "./token.js";

interface Call {
	method: string;
	path: string;
	body?: string;
}

/** A fetch that answers `METHOD /path` from a table (a 200 `{}` when unlisted), recording every call. */
function stub(replies: Record<string, number | Error | unknown>) {
	const calls: Call[] = [];
	const fn = (async (input: string | URL | Request, init?: RequestInit) => {
		const url = new URL(String(input));
		const method = init?.method ?? "GET";
		calls.push({
			method,
			path: `${url.pathname}${url.search}`,
			...(init?.body ? { body: String(init.body) } : {}),
		});
		const reply = replies[`${method} ${url.pathname}`] ?? 200;
		if (reply instanceof Error) throw reply;
		if (typeof reply === "number") return new Response(reply === 204 ? null : "{}", { status: reply });
		return new Response(JSON.stringify(reply), { status: 200 });
	}) as typeof fetch;
	return { fn, calls };
}

const SECRETS = "/orgs/acme/actions/secrets";
const LISTS = {
	[`GET ${SECRETS}`]: {
		secrets: [
			{ name: "ALL", visibility: "all" },
			{ name: "SOME", visibility: "selected" },
		],
	},
	[`GET ${SECRETS}/SOME/repositories`]: { total_count: 2, repositories: [{ id: 7 }, { id: 9 }] },
};

async function run(replies: Record<string, unknown>, args: string[], dryRun = false) {
	const { fn, calls } = stub(replies);
	const rows: ProbeRow[] = [];
	await tokenProbe({
		repo: "acme/widgets",
		baseUrl: "https://gh.test",
		fetch: fn,
		resolve: () => "tok",
		tokenNames: ["HOLOCRON_SECRETS_TOKEN", "HOLOCRON_ADMIN_TOKEN"],
	}).run({
		args: ["--layer", "ci", "--token-name", "HOLOCRON_SECRETS_TOKEN", ...args],
		dryRun,
		say: (r) => void rows.push(r),
		secret: () => {},
		write: async () => undefined,
		cleanup: () => {},
	});
	const writes = calls.filter((c) => c.method !== "GET");
	return { rows, writes, row: rows.find((r) => r.label === "Organization: Secrets") };
}

describe("token probe write check (--check-write)", () => {
	it("writes nothing and says read only checked, as the gap it is, without the flag", async () => {
		const { writes, row } = await run(LISTS, []);
		expect(writes).toEqual([]);
		expect(row).toEqual({
			status: "info",
			label: "Organization: Secrets",
			detail: "read /orgs/acme/actions/secrets, read only checked (needs write)",
		});
	});

	it("re-sets the current readers and reports write proved", async () => {
		const { writes, row } = await run({ ...LISTS, [`PUT ${SECRETS}/SOME/repositories`]: 204 }, ["--check-write"]);
		expect(writes).toEqual([
			{
				method: "PUT",
				path: `${SECRETS}/SOME/repositories`,
				body: JSON.stringify({ selected_repository_ids: [7, 9] }),
			},
		]);
		expect(row).toMatchObject({
			status: "ok",
			detail: expect.stringContaining("write proved: re-set the 2 readers"),
		});
	});

	it("fails a token whose write GitHub refuses, though its read passes", async () => {
		for (const status of [403, 404]) {
			const { row } = await run({ ...LISTS, [`PUT ${SECRETS}/SOME/repositories`]: status }, ["--check-write"]);
			expect(row).toMatchObject({ status: "fail", detail: expect.stringContaining(`write refused (${status})`) });
		}
	});

	it("fails on a write that breaks, a list that breaks and a request that does not go through", async () => {
		const put = await run({ ...LISTS, [`PUT ${SECRETS}/SOME/repositories`]: 500 }, ["--check-write"]);
		expect(put.row).toMatchObject({ status: "fail", detail: expect.stringContaining("write check: re-setting") });
		const listSecrets = await run({ ...LISTS, [`GET ${SECRETS}/SOME/repositories`]: 500 }, ["--check-write"]);
		expect(listSecrets.row).toMatchObject({
			status: "fail",
			detail: expect.stringContaining("listing the readers"),
		});
		expect(listSecrets.writes).toEqual([]);
		// The first list works for the permission read, so only the write check's own list can fail the second time.
		const offline = await run({ ...LISTS, [`PUT ${SECRETS}/SOME/repositories`]: new Error("reset") }, [
			"--check-write",
		]);
		expect(offline.row).toMatchObject({ status: "fail", detail: expect.stringContaining("write check: reset") });
	});

	it("fails when the secrets list itself breaks on the second read", async () => {
		let n = 0;
		const base = stub({});
		const fn = (async (input: string | URL | Request, init?: RequestInit) =>
			new URL(String(input)).pathname === SECRETS && ++n > 1
				? new Response("{}", { status: 502 })
				: base.fn(input, init)) as typeof fetch;
		const rows: ProbeRow[] = [];
		await tokenProbe({
			repo: "acme/widgets",
			baseUrl: "https://gh.test",
			fetch: fn,
			resolve: () => "tok",
			tokenNames: ["HOLOCRON_SECRETS_TOKEN"],
		}).run({
			args: ["--layer", "ci", "--token-name", "HOLOCRON_SECRETS_TOKEN", "--check-write"],
			dryRun: false,
			say: (r) => void rows.push(r),
			secret: () => {},
			write: async () => undefined,
			cleanup: () => {},
		});
		expect(rows.find((r) => r.label === "Organization: Secrets")).toMatchObject({
			status: "fail",
			detail: expect.stringContaining("listing secrets: 502"),
		});
	});

	it("writes nothing and says why when no secret has selected readers", async () => {
		const { writes, row } = await run({ [`GET ${SECRETS}`]: { secrets: [{ name: "ALL", visibility: "all" }] } }, [
			"--check-write",
		]);
		expect(writes).toEqual([]);
		expect(row).toMatchObject({
			status: "info",
			detail: expect.stringContaining("read only checked (needs write; write not tried: no organization secret"),
		});
	});

	it("treats a reply with no secrets list as no secret with selected readers", async () => {
		const { row } = await run({ [`GET ${SECRETS}`]: {} }, ["--check-write"]);
		expect(row?.detail).toContain("write not tried: no organization secret");
	});

	it("never re-sets a list GitHub did not return whole, since the write would drop the rest", async () => {
		const { writes, row } = await run(
			{ ...LISTS, [`GET ${SECRETS}/SOME/repositories`]: { total_count: 150, repositories: [{ id: 1 }] } },
			["--check-write"]
		);
		expect(writes).toEqual([]);
		expect(row?.detail).toContain("more than 100 readers");
	});

	it("re-sets an empty list when the reply carries no total or repositories", async () => {
		const { writes, row } = await run(
			{ ...LISTS, [`GET ${SECRETS}/SOME/repositories`]: {}, [`PUT ${SECRETS}/SOME/repositories`]: 204 },
			["--check-write"]
		);
		expect(writes[0]?.body).toBe(JSON.stringify({ selected_repository_ids: [] }));
		expect(row?.detail).toContain("write proved");
	});

	it("does not write on a dry run, and says so", async () => {
		const { writes, row } = await run(LISTS, ["--check-write"], true);
		expect(writes).toEqual([]);
		expect(row?.detail).toContain("write not tried: --dry-run");
	});

	it("tries no write for a required permission that has no safe one, which stays read only checked", async () => {
		const { writes, rows } = await run(LISTS, ["--check-write", "--token-name", "HOLOCRON_ADMIN_TOKEN"]);
		expect(writes).toEqual([]);
		expect(rows.find((r) => r.label === "Administration")?.detail).toBe(
			"read /repos/acme/widgets/actions/permissions, read only checked (needs write)"
		);
	});

	it("asks no more than a read of a permission marked read, even with the flag, and says read", async () => {
		const { writes, rows } = await run(LISTS, [
			"--check-write",
			"--token-name",
			"HOLOCRON_ADMIN_TOKEN",
			"--layer",
			"local",
		]);
		expect(writes).toEqual([]);
		expect(rows.find((r) => r.label === "Contents")).toEqual({
			status: "ok",
			label: "Contents",
			detail: "read /repos/acme/widgets/contents, needs read: read",
		});
	});

	it("tries no write for a permission it cannot reach", async () => {
		const denied = await run({ [`GET ${SECRETS}`]: 403 }, ["--check-write"]);
		expect(denied.writes).toEqual([]);
		expect(denied.row).toMatchObject({ status: "fail", detail: "no access (403)" });
	});
});
