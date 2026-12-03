import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { AUTH_HINT, createPlugin } from "./index.js";

describe("createPlugin", () => {
	it("wires the monitoring capability against the given fetch + token", () => {
		const stub = stubFetch([]);
		const plugin = createPlugin({
			cliToken: "test-token",
			accountId: "acct-1",
			fetch: stub.fetch,
		});
		expect(plugin.name).toBe("@theholocron/holocron-plugin-checkly");
		expect(typeof plugin.capabilities.monitoring).toBe("function");
	});
});

describe("createPlugin: whoami", () => {
	it("reports the accounts the key sees and that expiry is not exposed", async () => {
		const { fetch } = stubFetch([{ body: [{ id: "acct-1", name: "Holocron" }] }]);
		const rows = await createPlugin({ cliToken: "tok", accountId: "acct-1", fetch }).whoami({ dryRun: false });
		expect(rows.find((r) => r.id === "checkly:whoami:identity")).toMatchObject({ status: "ok" });
		expect(rows.some((r) => r.status === "fail")).toBe(false);
		expect(JSON.stringify(rows)).not.toContain('tok"');
	});

	it("fails with how to set a token when there is none", async () => {
		const rows = await createPlugin({ accountId: "a", env: {}, keyring: () => null }).whoami({ dryRun: false });
		expect(rows).toHaveLength(1);
		expect(rows[0]).toMatchObject({ id: "checkly:whoami:token", status: "fail" });
	});
});

describe("AUTH_HINT", () => {
	it("mentions the holocron new token command", () => {
		expect(AUTH_HINT).toMatch(/holocron new token checkly/);
	});
});
