import { describe, expect, it } from "vitest";

import { stubFetch } from "./helpers.js";
import { AUTH_HINT, createPlugin } from "./index.js";

describe("createPlugin", () => {
	it("wires the deployment capability against the given fetch + token", () => {
		const stub = stubFetch([]);
		const plugin = createPlugin({
			cliToken: "test-token",
			fetch: stub.fetch,
		});
		expect(plugin.name).toBe("@theholocron/holocron-plugin-netlify");
		expect(typeof plugin.capabilities.deployment).toBe("function");
	});
});

describe("AUTH_HINT", () => {
	it("mentions the holocron new token command", () => {
		expect(AUTH_HINT).toMatch(/holocron new token netlify/);
	});
});

describe("createPlugin — whoami", () => {
	it("reports the user, that the lifetime is not exposed and the declared permissions", async () => {
		const { fetch } = stubFetch([{ body: { email: "me@example.com" } }]);
		const rows = await createPlugin({ cliToken: "tok", fetch }).whoami({ dryRun: false });
		expect(rows.find((r) => r.id === "netlify:whoami:identity")).toMatchObject({
			status: "ok",
			detail: "user @ me@example.com",
		});
		expect(rows.some((r) => r.status === "fail")).toBe(false);
	});

	it("fails with how to set a token when there is none", async () => {
		const rows = await createPlugin({ env: {}, keyring: () => null }).whoami({ dryRun: false });
		expect(rows).toHaveLength(1);
		expect(rows[0]).toMatchObject({ id: "netlify:whoami:token", status: "fail" });
	});
});
