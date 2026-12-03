import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { AUTH_HINT, createPlugin } from "./index.js";

describe("createPlugin", () => {
	it("wires the vault capability against the given fetch + token", async () => {
		const stub = stubFetch([{ status: 200, body: { secrets: [{ secretKey: "API_KEY", secretValue: "x" }] } }]);
		const plugin = createPlugin({
			cliToken: "test-token",
			workspace: "ws-1",
			environment: "dev",
			fetch: stub.fetch,
		});
		expect(plugin.name).toBe("@theholocron/holocron-plugin-infisical");
		expect(typeof plugin.capabilities.vault).toBe("function");
		const vault = plugin.capabilities.vault!();
		expect(await vault.list()).toEqual(["API_KEY"]);
	});
});

describe("createPlugin — whoami", () => {
	it("reports the identity and says the lifetime is not exposed", async () => {
		const { fetch } = stubFetch([{ body: { workspaces: [{ name: "app" }] } }]);
		const rows = await createPlugin({ workspace: "w", environment: "dev", cliToken: "tok", fetch }).whoami({
			dryRun: false,
		});
		expect(rows.find((r) => r.id === "infisical:whoami:identity")?.status).toBe("ok");
		expect(rows.some((r) => r.status === "fail")).toBe(false);
	});

	it("fails with how to set a token when there is none", async () => {
		const rows = await createPlugin({ workspace: "w", environment: "dev", env: {}, keyring: () => null }).whoami({
			dryRun: false,
		});
		expect(rows[0]).toMatchObject({ id: "infisical:whoami:token", status: "fail" });
	});
});

describe("AUTH_HINT", () => {
	it("mentions the holocron new token command + Universal Auth guidance", () => {
		expect(AUTH_HINT).toMatch(/holocron new token infisical/);
		expect(AUTH_HINT).toMatch(/Universal Auth/);
	});
});
