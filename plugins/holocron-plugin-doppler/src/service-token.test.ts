import { ProviderApiError } from "@theholocron/cli";
import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createPlugin } from "./index.js";

const SECRET = "dp.st.minted-secret";
const PERSONAL = "dp.pt.personal";
const NOW = () => new Date("2026-11-29T00:00:00.000Z");
const CONFIGS = { ci: "ci", prod: "prd" };

function plugin(
	responses: Parameters<typeof stubFetch>[0],
	over: { project?: string | null; configs?: Record<string, string> | null } = {}
) {
	const { fetch, calls } = stubFetch(responses);
	const project = over.project === null ? undefined : (over.project ?? "holocron");
	const configs = over.configs === null ? undefined : (over.configs ?? CONFIGS);
	// `project` and `config` are the vault's required options; minting reads `project` and `configs`.
	const made = createPlugin({ cliToken: PERSONAL, project: project as string, config: "dev", configs, fetch });
	return { made, calls };
}

describe("mintToken (doppler)", () => {
	it("makes a read-only service token for the project and the layer's config and returns the value once", async () => {
		const { made, calls } = plugin([{ body: { key: SECRET, slug: "slug-1", expires_at: null } }]);
		const result = await made.mintToken({ name: "holocron-doppler-ci", layer: "ci", now: NOW });
		expect(result).toMatchObject({
			value: SECRET,
			envName: "HOLOCRON_DOPPLER_SERVICE_TOKEN",
			id: "slug-1",
			expiresAt: "2027-02-27T00:00:00.000Z",
		});
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toContain("/v3/configs/config/tokens");
		expect(calls[0]?.headers.authorization).toBe(`Bearer ${PERSONAL}`);
		expect(calls[0]?.body).toEqual({
			project: "holocron",
			config: "ci",
			name: "holocron-doppler-ci",
			access: "read",
			expire_at: "2027-02-27T00:00:00.000Z",
		});
		const notes = result.notes.join(" ");
		expect(notes).toContain("`ci` config of `holocron`");
		expect(JSON.stringify(result.notes)).not.toContain(SECRET);
	});

	it("uses the caller's expiry and, with no clock given, the real one", async () => {
		const { made, calls } = plugin([{ body: { key: SECRET, slug: "s" } }]);
		const before = Date.now();
		await made.mintToken({ name: "n", layer: "prod", expiresInDays: 1 });
		const at = Date.parse((calls[0]?.body as { expire_at: string }).expire_at);
		expect(at - before).toBeGreaterThan(86_400_000 - 5000);
		expect(at - before).toBeLessThan(86_400_000 + 5000);
		expect((calls[0]?.body as { config: string }).config).toBe("prd");
	});

	it("refuses a layer with no declared permissions, before any call", async () => {
		const { made, calls } = plugin([]);
		await expect(made.mintToken({ name: "n", layer: "local" })).rejects.toThrow(/declares no permissions/);
		expect(calls).toHaveLength(0);
	});

	it("refuses with no project, before any call", async () => {
		const { made, calls } = plugin([], { project: null });
		await expect(made.mintToken({ name: "n", layer: "ci" })).rejects.toThrow(/project is required/);
		expect(calls).toHaveLength(0);
	});

	it("refuses a layer with no config, before any call", async () => {
		const { made, calls } = plugin([], { configs: { prod: "prd" } });
		await expect(made.mintToken({ name: "n", layer: "ci" })).rejects.toThrow(/no Doppler config is named for `ci`/);
		expect(calls).toHaveLength(0);
	});

	it("refuses with no configs option at all", async () => {
		const { made, calls } = plugin([], { configs: null });
		await expect(made.mintToken({ name: "n", layer: "ci" })).rejects.toThrow(/configs option/);
		expect(calls).toHaveLength(0);
	});

	it("fails when Doppler returns no value", async () => {
		const { made } = plugin([{ body: { slug: "s" } }]);
		await expect(made.mintToken({ name: "n", layer: "ci" })).rejects.toThrow(/no value/);
	});
});

describe("revokeToken (doppler)", () => {
	it("deletes by slug in the project and config, sending the slug in the body", async () => {
		const { made, calls } = plugin([{ body: { success: true } }]);
		const result = await made.revokeToken({ id: "slug/1 x" });
		expect(result.revoked).toBe(true);
		expect(calls[0]?.method).toBe("DELETE");
		expect(calls[0]?.url).toMatch(/\/v3\/configs\/config\/tokens\/token$/);
		expect(calls[0]?.body).toEqual({ project: "holocron", config: "ci", slug: "slug/1 x" });
	});

	it("tries the next config when the first has no such token", async () => {
		const { made, calls } = plugin([{ status: 404, body: { messages: ["nope"] } }, { body: { success: true } }]);
		const result = await made.revokeToken({ id: "s" });
		expect(result.revoked).toBe(true);
		expect(calls.map((c) => (c.body as { config: string }).config)).toEqual(["ci", "prd"]);
	});

	it("reports a token no config has as not revoked, never an error", async () => {
		const { made } = plugin([
			{ status: 404, body: { messages: ["nope"] } },
			{ status: 404, body: { messages: ["nope"] } },
		]);
		const result = await made.revokeToken({ id: "s" });
		expect(result.revoked).toBe(false);
		expect(result.notes.join(" ")).toContain("`ci`, `prd`");
	});

	it("searches a config named for two layers once", async () => {
		const { made, calls } = plugin([{ status: 404, body: {} }], { configs: { ci: "x", prod: "x" } });
		expect((await made.revokeToken({ id: "s" })).revoked).toBe(false);
		expect(calls).toHaveLength(1);
	});

	it("throws any other refusal", async () => {
		const { made } = plugin([{ status: 403, body: { messages: ["forbidden"] } }]);
		const err = await made.revokeToken({ id: "s" }).catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as ProviderApiError).status).toBe(403);
	});

	it("refuses with no project or no config, before any call", async () => {
		const noProject = plugin([], { project: null });
		await expect(noProject.made.revokeToken({ id: "s" })).rejects.toThrow(/project is required/);
		const noConfigs = plugin([], { configs: null });
		await expect(noConfigs.made.revokeToken({ id: "s" })).rejects.toThrow(/config is required/);
		expect(noProject.calls).toHaveLength(0);
		expect(noConfigs.calls).toHaveLength(0);
	});
});
