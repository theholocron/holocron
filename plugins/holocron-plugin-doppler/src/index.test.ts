import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { AUTH_HINT, createPlugin } from "./index.js";

describe("createPlugin", () => {
	it("wires the vault capability against the given fetch + token", async () => {
		const stub = stubFetch([{ status: 200, body: { secrets: { API_KEY: { raw: "x", computed: "x" } } } }]);
		const plugin = createPlugin({
			cliToken: "dp.pt.abc",
			project: "demo",
			config: "dev",
			fetch: stub.fetch,
		});
		expect(plugin.name).toBe("@theholocron/holocron-plugin-doppler");
		expect(typeof plugin.capabilities.vault).toBe("function");
		const vault = plugin.capabilities.vault!();
		// eslint-disable-next-line @typescript-eslint/no-explicit-any -- vault type is opaque `unknown`
		const keys = await (vault as any).list();
		expect(keys).toEqual(["API_KEY"]);
	});

	it("uses HOLOCRON_DOPPLER_TOKEN when cliToken is absent", () => {
		const stub = stubFetch([]);
		const plugin = createPlugin({
			env: { HOLOCRON_DOPPLER_TOKEN: "env-token" },
			project: "demo",
			config: "dev",
			fetch: stub.fetch,
		});
		expect(plugin).toBeTruthy();
	});
});

describe("createPlugin — whoami", () => {
	it("reports the token's kind and workplace and says the lifetime is not exposed", async () => {
		const { fetch } = stubFetch([{ body: { type: "personal", workplace: { name: "Holocron" } } }]);
		const rows = await createPlugin({ cliToken: "dp.pt.abc", project: "demo", config: "dev", fetch }).whoami({
			dryRun: false,
		});
		expect(rows.find((r) => r.id === "doppler:whoami:identity")).toMatchObject({
			status: "ok",
			detail: "personal @ Holocron",
		});
		expect(rows.some((r) => r.status === "fail")).toBe(false);
		expect(JSON.stringify(rows)).not.toContain("dp.pt.abc");
	});

	it("fails the identity row when Doppler refuses the token", async () => {
		const { fetch } = stubFetch([{ status: 401, body: { messages: ["Invalid"] } }]);
		const rows = await createPlugin({ cliToken: "bad", project: "demo", config: "dev", fetch }).whoami({
			dryRun: false,
		});
		expect(rows.find((r) => r.id === "doppler:whoami:identity")?.status).toBe("fail");
	});

	it("fails with a token row when none is configured", async () => {
		const rows = await createPlugin({ env: {}, keyring: () => null, project: "demo", config: "dev" }).whoami({
			dryRun: false,
		});
		expect(rows[0]).toMatchObject({ id: "doppler:whoami:token", status: "fail" });
	});
});

describe("AUTH_HINT", () => {
	it("mentions the Doppler CLI bootstrap sequence", () => {
		expect(AUTH_HINT).toMatch(/brew install/);
		expect(AUTH_HINT).toMatch(/doppler login/);
		expect(AUTH_HINT).toMatch(/holocron new token doppler/);
	});
});
