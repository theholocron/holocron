import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { AUTH_HINT, AuthError, BetterAuthAuth, createPlugin } from "./index.js";

const ENV = { BETTER_AUTH_URL: "https://app.example.com" };

describe("createPlugin", () => {
	it("defers a missing key or address to the first call that needs it", async () => {
		const auth = createPlugin({ env: {} }).capabilities.auth();
		await expect(auth.describe()).resolves.toBeDefined();
		await expect(auth.whoami()).rejects.toBeInstanceOf(AuthError);
	});

	it("says the address is missing when only the key is set", async () => {
		const auth = createPlugin({ cliToken: "key_1", env: {} }).capabilities.auth();
		await expect(auth.whoami()).rejects.toThrow(/BETTER_AUTH_URL/);
	});

	it("wires the auth capability and names the plugin", () => {
		const plugin = createPlugin({ cliToken: "key_1", env: ENV });
		expect(plugin.name).toBe("@theholocron/holocron-plugin-better-auth");
		expect(plugin.capabilities.auth()).toBeInstanceOf(BetterAuthAuth);
	});

	it("sends the key to the application's own address, once-built client reused", async () => {
		const { fetch, calls } = stubFetch([{ body: { users: [], total: 3 } }, { body: { users: [], total: 3 } }]);
		const auth = createPlugin({ cliToken: "key_1", env: ENV, basePath: "/auth", fetch }).capabilities.auth();
		await auth.whoami();
		await auth.whoami();
		expect(calls[0]?.url).toBe("https://app.example.com/auth/admin/list-users?limit=1");
		expect(calls[0]?.headers["x-api-key"]).toBe("key_1");
		expect(calls).toHaveLength(2);
	});

	it("never sends BETTER_AUTH_SECRET anywhere", async () => {
		const { fetch, calls } = stubFetch([{ body: { users: [], total: 0 } }]);
		const auth = createPlugin({
			cliToken: "key_1",
			env: { ...ENV, BETTER_AUTH_SECRET: "signing-secret-do-not-send" },
			fetch,
		}).capabilities.auth();
		await auth.whoami();
		expect(JSON.stringify(calls)).not.toContain("signing-secret-do-not-send");
	});

	it("tells the user how to make the key, and to leave the signing secret alone", () => {
		expect(AUTH_HINT).toMatch(/holocron new token better-auth/);
		expect(AUTH_HINT).toMatch(/BETTER_AUTH_SECRET/);
	});
});

describe("createPlugin — whoami", () => {
	it("names the application and says Better Auth exposes no key expiry", async () => {
		const { fetch } = stubFetch([{ body: { users: [], total: 5 } }]);
		const rows = await createPlugin({ cliToken: "key_1", env: ENV, fetch }).whoami({ dryRun: false });
		expect(rows.find((r) => r.id === "better-auth:whoami:identity")?.detail).toContain("app.example.com");
		expect(rows.find((r) => r.id === "better-auth:whoami:rotation")?.status).toBe("skip");
		expect(JSON.stringify(rows)).not.toContain("key_1");
	});

	it("fails the identity row for a refused key", async () => {
		const { fetch } = stubFetch([{ status: 401, text: "unauthorized" }]);
		const rows = await createPlugin({ cliToken: "key_1", env: ENV, fetch }).whoami({ dryRun: false });
		expect(rows.find((r) => r.id === "better-auth:whoami:identity")?.status).toBe("fail");
	});
});

describe("createPlugin — connection probe", () => {
	it("is offered, and writes nothing", () => {
		const probe = createPlugin({ cliToken: "key_1", env: ENV }).probes.connection;
		expect(probe.writes).toBe(false);
	});
});
