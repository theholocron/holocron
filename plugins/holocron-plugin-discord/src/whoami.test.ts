import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createPlugin } from "./index.js";

const BASE = "https://discord.test/api/v10";

describe("createPlugin: whoami", () => {
	it("names the bot and never prints the token", async () => {
		const { fetch, calls } = stubFetch([{ status: 200, body: { id: "9", name: "Holonet" } }]);
		const rows = await createPlugin({ cliToken: "bot-tok", baseUrl: BASE, fetch, unsafeBotBaseUrl: true }).whoami({
			dryRun: false,
		});
		expect(rows.find((r) => r.id === "discord:whoami:identity")).toMatchObject({ status: "ok" });
		expect(rows.some((r) => r.status === "fail")).toBe(false);
		expect(calls[0]?.url).toBe(`${BASE}/applications/@me`);
		expect(JSON.stringify(rows)).not.toContain("bot-tok");
	});

	it("fails when Discord refuses the token", async () => {
		const { fetch } = stubFetch([{ status: 401, body: { message: "401: Unauthorized" } }]);
		const rows = await createPlugin({ cliToken: "bad", baseUrl: BASE, fetch, unsafeBotBaseUrl: true }).whoami({
			dryRun: false,
		});
		expect(rows.find((r) => r.id === "discord:whoami:identity")?.status).toBe("fail");
	});

	it("fails with how to set a token when there is none", async () => {
		const rows = await createPlugin({ env: {}, keyring: () => null }).whoami({ dryRun: false });
		expect(rows[0]).toMatchObject({ id: "discord:whoami:token", status: "fail" });
	});
});
