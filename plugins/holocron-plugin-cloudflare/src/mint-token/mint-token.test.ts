import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { cfOk } from "../helpers.js";
import { createPlugin } from "../index.js";

const SECRET = "cf-minted-secret";
const now = () => new Date("2026-11-28T00:00:00Z");

const groups = [
	{ id: "g-zone", name: "Zone Read" },
	{ id: "g-dns", name: "DNS Write" },
	{ id: "g-routes", name: "Workers Routes Write" },
	{ id: "g-scripts", name: "Workers Scripts Write" },
	{ id: "g-pages", name: "Pages Write" },
	{ id: "g-tunnel", name: "Cloudflare Tunnel Write" },
	{ id: "g-notify", name: "Notifications Write" },
];

function plugin(responses: Parameters<typeof stubFetch>[0], over: { accountId?: string | null } = {}) {
	const { fetch, calls } = stubFetch(responses);
	const accountId = over.accountId === null ? undefined : (over.accountId ?? "acc-1");
	return {
		mint: createPlugin({ cliToken: "bootstrap", fetch, env: {}, ...(accountId ? { accountId } : {}) }).mintToken,
		calls,
	};
}

describe("mintToken (cloudflare)", () => {
	it("makes a ci token with only the declared Pages permission, on the account", async () => {
		const { mint, calls } = plugin([
			cfOk(groups),
			cfOk({ id: "tok-1", value: SECRET, expires_on: "2027-02-26T00:00:00.000Z" }),
		]);
		const made = await mint({ name: "holocron-cloudflare-ci", layer: "ci", now });
		expect(made).toMatchObject({
			value: SECRET,
			envName: "HOLOCRON_CLOUDFLARE_TOKEN",
			id: "tok-1",
			expiresAt: "2027-02-26T00:00:00.000Z",
		});
		expect(made.notes[0]).toContain("pages (account)");
		expect(made.notes).toHaveLength(1);
		const body = calls[1]?.body as { name: string; policies: unknown[]; expires_on: string };
		expect(body.name).toBe("holocron-cloudflare-ci");
		expect(body.policies).toEqual([
			{
				effect: "allow",
				resources: { "com.cloudflare.api.account.acc-1": "*" },
				permission_groups: [{ id: "g-pages" }],
			},
		]);
		expect(body.expires_on).toBe("2027-02-26T00:00:00.000Z");
	});

	it("makes a dev token with every declared permission, split by where it applies", async () => {
		const { mint, calls } = plugin([cfOk(groups), cfOk({ id: "tok-2", value: SECRET })]);
		const made = await mint({ name: "n", layer: "dev", expiresInDays: 10, now });
		const body = calls[1]?.body as {
			policies: { resources: Record<string, string>; permission_groups: { id: string }[] }[];
			expires_on: string;
		};
		expect(body.policies.map((p) => Object.keys(p.resources)[0])).toEqual([
			"com.cloudflare.api.account.acc-1",
			"com.cloudflare.api.account.zone.*",
		]);
		expect(body.policies[0]?.permission_groups.map((g) => g.id)).toEqual([
			"g-scripts",
			"g-pages",
			"g-tunnel",
			"g-notify",
		]);
		expect(body.policies[1]?.permission_groups.map((g) => g.id)).toEqual(["g-zone", "g-dns", "g-routes"]);
		expect(body.expires_on).toBe("2026-12-08T00:00:00.000Z");
		expect(made.notes.join(" ")).toContain("zone permissions cover every zone");
		expect(made).not.toHaveProperty("expiresAt");
	});

	it("takes the first name Cloudflare lists when a permission has more than one", async () => {
		const renamed = groups.map((g) => (g.id === "g-pages" ? { ...g, name: "Cloudflare Pages Write" } : g));
		const { mint, calls } = plugin([cfOk(renamed), cfOk({ id: "t", value: SECRET })]);
		await mint({ name: "n", layer: "ci", now });
		expect(JSON.stringify(calls[1]?.body)).toContain("g-pages");
	});

	it("refuses a layer that declares no permissions, before calling Cloudflare", async () => {
		const { mint, calls } = plugin([]);
		await expect(mint({ name: "n", layer: "prod", now })).rejects.toThrow(/declares no permissions for `prod`/);
		expect(calls).toHaveLength(0);
	});

	it("refuses without an account id, before calling Cloudflare", async () => {
		const { mint, calls } = plugin([], { accountId: null });
		await expect(mint({ name: "n", layer: "ci", now })).rejects.toThrow(/accountId is required/);
		expect(calls).toHaveLength(0);
	});

	it("refuses, and makes nothing, when Cloudflare lists no group for a permission, naming near ones", async () => {
		const { mint, calls } = plugin([cfOk([{ id: "x", name: "Pages Read" }])]);
		const err = await mint({ name: "n", layer: "ci", now }).catch((e: unknown) => e);
		expect((err as Error).message).toContain("no permission group for `pages`");
		expect((err as Error).message).toContain("near names: Pages Read");
		expect(calls).toHaveLength(1);
	});

	it("says so when no near name exists", async () => {
		const { mint } = plugin([cfOk([])]);
		const err = await mint({ name: "n", layer: "ci", now }).catch((e: unknown) => e);
		expect((err as Error).message).not.toContain("near names");
	});

	it("fails when Cloudflare returns no value", async () => {
		const { mint } = plugin([cfOk(groups), cfOk({ id: "t", value: "" })]);
		await expect(mint({ name: "n", layer: "ci", now })).rejects.toThrow(/returned no value/);
	});

	it("uses the real clock when none is given", async () => {
		const { mint, calls } = plugin([cfOk(groups), cfOk({ id: "t", value: SECRET })]);
		await mint({ name: "n", layer: "ci" });
		const { expires_on } = calls[1]?.body as { expires_on: string };
		expect(new Date(expires_on).getTime()).toBeGreaterThan(Date.now());
	});
});
