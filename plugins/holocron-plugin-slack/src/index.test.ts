import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createContext, createPlugin } from "./index.js";

describe("createPlugin", () => {
	it("returns a plugin with a notifications capability factory", () => {
		const plugin = createPlugin({ cliToken: "xoxb-test" });
		expect(plugin.name).toBe("@theholocron/holocron-plugin-slack");
		expect(typeof plugin.capabilities.notifications).toBe("function");
	});

	it("capability has correct key and providerName", () => {
		const plugin = createPlugin({ cliToken: "xoxb-test" });
		const cap = plugin.capabilities.notifications();
		expect(cap.key).toBe("notifications");
		expect(cap.providerName).toBe("slack");
	});
});

describe("createContext — lazy client", () => {
	it("does not resolve the token at construction (no token → no throw)", () => {
		expect(() => createContext({})).not.toThrow();
	});

	it("memoizes the client across calls", () => {
		const ctx = createContext({ cliToken: "xoxb-test", baseUrl: "https://slack.test/api" });
		expect(ctx.client()).toBe(ctx.client());
	});
});

describe("createPlugin — whoami", () => {
	it("reports the bot and workspace, and says the lifetime is not exposed", async () => {
		const { fetch } = stubFetch([{ body: { ok: true, user: "bot", team: "Holocron" } }]);
		const rows = await createPlugin({ cliToken: "xoxb-test", fetch }).whoami({ dryRun: false });
		expect(rows.find((r) => r.id === "slack:whoami:identity")?.status).toBe("ok");
		expect(rows.some((r) => r.status === "fail")).toBe(false);
	});

	it("fails with how to set a token when there is none", async () => {
		const rows = await createPlugin({ env: {}, keyring: () => null }).whoami({ dryRun: false });
		expect(rows).toHaveLength(1);
		expect(rows[0]).toMatchObject({ id: "slack:whoami:token", status: "fail" });
	});
});
