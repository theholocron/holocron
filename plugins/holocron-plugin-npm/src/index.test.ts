import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { AUTH_HINT, AuthError, createPlugin, NpmRegistry, tokens } from "./index.js";

describe("createPlugin", () => {
	it("wires the registry capability", () => {
		const plugin = createPlugin({ cliToken: "npm-tok", env: {} });
		expect(plugin.name).toBe("@theholocron/holocron-plugin-npm");
		const cap = plugin.capabilities.registry();
		expect(cap).toBeInstanceOf(NpmRegistry);
		expect(cap.key).toBe("registry");
		expect(cap.providerName).toBe("npm");
		expect(plugin.probes.token.writes).toBe(false);
	});

	it("defers the missing-token AuthError to the first call", async () => {
		const registry = createPlugin({ env: {}, keyring: () => null }).capabilities.registry();
		await expect(registry.whoami()).rejects.toBeInstanceOf(AuthError);
	});

	it("reuses one client and reads the token from HOLOCRON_NPM_TOKEN before NPM_TOKEN", async () => {
		const { fetch, calls } = stubFetch([{ body: { username: "a" } }, { body: { username: "a" } }]);
		const registry = createPlugin({
			env: { HOLOCRON_NPM_TOKEN: "h", NPM_TOKEN: "n" },
			fetch,
		}).capabilities.registry();
		await registry.whoami();
		await registry.whoami();
		expect(calls.map((c) => c.headers.authorization)).toEqual(["Bearer h", "Bearer h"]);
	});

	it("falls back to the bare NPM_TOKEN and passes baseUrl through", async () => {
		const { fetch, calls } = stubFetch([{ body: { username: "a" } }]);
		await createPlugin({ env: { NPM_TOKEN: "n" }, baseUrl: "https://r.test.invalid", fetch })
			.capabilities.registry()
			.whoami();
		expect(calls[0]?.url).toBe("https://r.test.invalid/-/whoami");
		expect(calls[0]?.headers.authorization).toBe("Bearer n");
	});
});

describe("whoami", () => {
	const run = (responses: Parameters<typeof stubFetch>[0], opts: Record<string, unknown> = {}) => {
		const { fetch, calls } = stubFetch(responses);
		const rows = createPlugin({ cliToken: "npm-tok", fetch, env: {}, ...opts } as never).whoami({ dryRun: false });
		return { rows, calls };
	};

	it("names the user, says the rotation is not exposed and names the probe that proves the rest", async () => {
		const { rows } = run([{ body: { username: "holocron-bot" } }]);
		const out = await rows;
		expect(out[0]).toMatchObject({ id: "npm:whoami:identity", status: "ok", detail: "user holocron-bot" });
		expect(out.find((r) => r.id === "npm:whoami:rotation")?.detail).toContain("does not expose");
		expect(out.find((r) => r.id === "npm:whoami:permissions")?.detail).toContain(
			"holocron probe npm token --environment agent"
		);
		expect(JSON.stringify(out)).not.toContain("npm-tok");
	});

	it("fails when the registry refuses the token", async () => {
		const out = await run([{ status: 401, body: {} }]).rows;
		expect(out).toHaveLength(1);
		expect(out[0]).toMatchObject({ id: "npm:whoami:identity", status: "fail" });
	});

	it("fails with no token", async () => {
		const out = await run([], { cliToken: undefined, keyring: () => null }).rows;
		expect(out[0]).toMatchObject({ id: "npm:whoami:token", status: "fail" });
	});
});

describe("the plugin's exports", () => {
	it("declares the npm token for the agent layer only, with a 30 day rotation", () => {
		expect(tokens).toEqual([
			{
				envName: "HOLOCRON_NPM_TOKEN",
				vendorEnvName: "NPM_TOKEN",
				keyringKey: "npm.stage",
				page: "https://www.npmjs.com/settings/~/tokens",
				expect: { layers: ["agent"], rotation: { maxAgeDays: 30, warnDays: 7 } },
			},
		]);
	});

	it("has an AUTH_HINT that names the token page and the command", () => {
		expect(AUTH_HINT).toContain("https://www.npmjs.com/settings/~/tokens");
		expect(AUTH_HINT).toContain("holocron new token npm.stage");
	});
});
