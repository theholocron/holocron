import type { ProbeRow } from "@theholocron/cli";
import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { NpmRegistry } from "../../capabilities/registry.js";
import { createNpmClient } from "../../rest.js";
import { parseTokenArgs } from "./parse-token-args.js";
import { tokenProbe } from "./token.js";

type Response = Parameters<typeof stubFetch>[0][number];

async function check(response: Response, over: { args?: string[]; throws?: boolean; noToken?: boolean } = {}) {
	const { fetch, calls } = stubFetch([response]);
	const client = createNpmClient({ token: "npm-tok", fetch });
	const rows: ProbeRow[] = [];
	const secrets: Array<string | undefined> = [];
	const writes: unknown[][] = [];
	const probe = tokenProbe({
		registry: () =>
			over.throws
				? ({
						key: "registry",
						providerName: "npm",
						whoami: async () => {
							throw new Error("network down");
						},
						latestVersion: async () => undefined,
					} as never)
				: new NpmRegistry(() => client),
		token: () => {
			if (over.noToken) throw new Error("no npm token found");
			return "npm-tok";
		},
		now: () => new Date("2026-12-01T00:00:00Z"),
	});
	await probe.run({
		...(over.args ? { args: over.args } : {}),
		dryRun: false,
		say: (r) => void rows.push(r),
		secret: (v) => void secrets.push(v),
		write: async (...args: unknown[]) => {
			writes.push(args);
			return undefined;
		},
		cleanup: () => {},
	});
	return { rows, secrets, probe, calls, writes };
}

const row = (rows: ProbeRow[], label: string) => rows.find((r) => r.label === label);

describe("token probe", () => {
	it("only reads, accepts another token, and never prints the token", async () => {
		const { probe, secrets, rows, calls, writes } = await check({ body: { username: "holocron-bot" } });
		expect(probe.writes).toBe(false);
		expect(probe.acceptsToken).toBe(true);
		expect(secrets).toEqual(["npm-tok"]);
		expect(JSON.stringify(rows)).not.toContain("npm-tok");
		expect(calls.map((c) => new URL(c.url).pathname)).toEqual(["/-/whoami"]);
		expect(calls.every((c) => c.method === "GET")).toBe(true);
		expect(writes).toEqual([]);
	});

	it("fails the token row for a missing token and still reports what needs no token", async () => {
		const { rows, calls, secrets } = await check({ body: {} }, { noToken: true, args: ["--layer", "agent"] });
		expect(row(rows, "token")).toMatchObject({ status: "fail", detail: "no npm token found" });
		expect(row(rows, "valid")).toMatchObject({ status: "info" });
		expect(row(rows, "agent")).toMatchObject({ status: "ok" });
		expect(row(rows, "rotation")).toMatchObject({ status: "info" });
		expect(row(rows, "permissions")).toMatchObject({ status: "info" });
		expect(calls).toEqual([]);
		expect(secrets).toEqual([]);
	});

	it("reports the token as set and valid, naming the user", async () => {
		const { rows } = await check({ body: { username: "holocron-bot" } });
		expect(row(rows, "token")).toMatchObject({ status: "ok", detail: "set" });
		expect(row(rows, "valid")).toMatchObject({ status: "ok" });
		expect(row(rows, "valid")?.detail).toContain("holocron-bot");
	});

	it("says the rotation is not exposed as info, never a pass", async () => {
		const { rows } = await check({ body: { username: "holocron-bot" } });
		expect(row(rows, "Rotation")).toMatchObject({ status: "heading" });
		const rotation = row(rows, "rotation");
		expect(rotation).toMatchObject({ status: "info" });
		expect(rotation?.detail).toContain("does not expose");
		expect(rotation?.detail).toContain("30 days");
	});

	it("says plainly that it cannot tell a stage-only token from one that can publish", async () => {
		const { rows } = await check({ body: { username: "holocron-bot" } });
		expect(row(rows, "permissions")).toMatchObject({ status: "info" });
		expect(row(rows, "permissions")?.detail).toContain("cannot tell a stage-only token from one that can publish");
	});

	it.each([401, 403])("fails the valid row for a refused token (%i)", async (status) => {
		const { rows } = await check({ status, body: { error: "unauthorized" } });
		expect(row(rows, "valid")).toMatchObject({ status: "fail" });
		expect(row(rows, "valid")?.detail).toContain(`refused the token (${status})`);
		expect(row(rows, "rotation")).toMatchObject({ status: "info" });
	});

	it("fails the valid row with the error for a 500", async () => {
		const { rows } = await check({ status: 500, body: {} });
		expect(row(rows, "valid")).toMatchObject({ status: "fail" });
		expect(row(rows, "valid")?.detail).not.toContain("refused");
	});

	it("fails the valid row when the request itself fails", async () => {
		const { rows } = await check({ body: {} }, { throws: true });
		expect(row(rows, "valid")).toMatchObject({ status: "fail", detail: "network down" });
	});

	it("accepts the agent layer and only describes any other", async () => {
		const agent = await check(
			{ body: { username: "a" } },
			{ args: ["--layer", "agent", "--token-name", "HOLOCRON_NPM_TOKEN"] }
		);
		expect(row(agent.rows, "agent")).toMatchObject({ status: "ok" });
		const ci = await check({ body: { username: "a" } }, { args: ["--layer=ci"] });
		expect(row(ci.rows, "ci")).toMatchObject({ status: "info" });
		expect(row(ci.rows, "rotation")?.detail).toContain("30 days");
	});
});

describe("token probe clock", () => {
	it("uses the real clock when none is given", async () => {
		const rows: ProbeRow[] = [];
		const probe = tokenProbe({
			registry: () =>
				({ key: "registry", providerName: "npm", whoami: async () => ({ username: "a" }) }) as never,
			token: () => "npm-tok",
		});
		await probe.run({
			dryRun: false,
			say: (r) => void rows.push(r),
			secret: () => {},
			write: async () => undefined,
			cleanup: () => {},
		});
		expect(row(rows, "rotation")).toMatchObject({ status: "info" });
	});
});

describe("parseTokenArgs", () => {
	it("reads both spellings of --layer and --token-name", () => {
		expect(parseTokenArgs(["--layer", "agent", "--token-name", "X"])).toEqual({ layer: "agent", tokenName: "X" });
		expect(parseTokenArgs(["--layer=agent", "--token-name=X"])).toEqual({ layer: "agent", tokenName: "X" });
	});

	it("is empty with no flags", () => {
		expect(parseTokenArgs(["--other", "x"])).toEqual({});
		expect(parseTokenArgs([])).toEqual({});
	});
});
