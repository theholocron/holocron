import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createPlugin } from "./index.js";

describe("createPlugin — whoami", () => {
	it("describes the read token by default, with its expiry from GitHub", async () => {
		const { fetch } = stubFetch([
			{
				body: { login: "octocat", name: null, email: null },
				headers: { "github-authentication-token-expiration": "2099-01-01 00:00:00 UTC" },
			},
		]);
		const rows = await createPlugin({ repo: "o/r", cliToken: "tok", fetch }).whoami({ dryRun: false });
		expect(rows[0]).toMatchObject({ id: "github:whoami:token", status: "ok" });
		expect(String(rows[0]?.detail)).toContain("HOLOCRON_READ_TOKEN (the default");
		expect(rows.find((r) => r.id === "github:whoami:identity")?.detail).toBe("user @ octocat");
		expect(rows.some((r) => r.status === "fail")).toBe(false);
	});

	it("describes the token the whoamiToken option names", async () => {
		const { fetch } = stubFetch([{ body: { login: "octocat", name: null, email: null } }]);
		const rows = await createPlugin({
			repo: "o/r",
			whoamiToken: "HOLOCRON_ADMIN_TOKEN",
			cliToken: "tok",
			fetch,
		}).whoami({ dryRun: false });
		expect(String(rows[0]?.detail)).toContain("HOLOCRON_ADMIN_TOKEN (chosen by the whoamiToken option");
	});

	it("fails naming the known tokens for an unknown name", async () => {
		const rows = await createPlugin({ repo: "o/r", whoamiToken: "NOPE", cliToken: "tok" }).whoami({
			dryRun: false,
		});
		expect(rows).toHaveLength(1);
		expect(rows[0]).toMatchObject({ status: "fail" });
		expect(rows[0]?.problems[0]).toContain("HOLOCRON_READ_TOKEN");
	});

	it("fails when the chosen token is not set", async () => {
		const rows = await createPlugin({ repo: "o/r", env: {}, keyring: () => null }).whoami({ dryRun: false });
		expect(rows[1]).toMatchObject({ id: "github:whoami:token", status: "fail" });
	});
});
