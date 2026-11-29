import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { AuthError, createPlugin, NeonStorage } from "./index.js";

describe("createPlugin", () => {
	it("defers the missing-token AuthError to the first authenticated call", async () => {
		const storage = createPlugin({ projectId: "p1", env: {} }).capabilities.storage();
		await expect(storage.getConnectionString("main")).rejects.toBeInstanceOf(AuthError);
	});

	it("loads without a projectId, and asks for it only when the storage capability is used", () => {
		const plugin = createPlugin({ cliToken: "t" });
		expect(typeof plugin.whoami).toBe("function");
		expect(typeof plugin.mintToken).toBe("function");
		expect(() => plugin.capabilities.storage()).toThrow(/projectId/);
	});

	it("loads with no options at all, as `provider neon token` does with no Neon block", () => {
		expect(() => createPlugin()).not.toThrow();
	});

	it("wires the storage capability", () => {
		const plugin = createPlugin({ projectId: "ancient-resonance-1", cliToken: "pat" });
		expect(plugin.name).toBe("@theholocron/holocron-plugin-neon");
		expect(plugin.capabilities.storage()).toBeInstanceOf(NeonStorage);
	});

	it("passes fetch + baseUrl through to the REST client", async () => {
		let captured: string | null = null;
		const fakeFetch: typeof fetch = async (input) => {
			captured = typeof input === "string" ? input : input.toString();
			return new Response('{"branches":[]}', { status: 200 });
		};
		const plugin = createPlugin({
			projectId: "p1",
			cliToken: "pat",
			baseUrl: "https://test.invalid",
			fetch: fakeFetch,
		});
		await plugin.capabilities.storage().listBranches!();
		expect(captured).toBe("https://test.invalid/projects/p1/branches");
	});
});

describe("createPlugin — whoami", () => {
	it("reports the user and does not fail on the unexposed lifetime", async () => {
		const { fetch } = stubFetch([{ body: { email: "me@example.com" } }]);
		const rows = await createPlugin({ projectId: "p", cliToken: "tok", fetch }).whoami({ dryRun: false });
		expect(rows.find((r) => r.id === "neon:whoami:identity")).toMatchObject({
			status: "ok",
			detail: "user @ me@example.com",
		});
		expect(rows.some((r) => r.status === "fail")).toBe(false);
	});

	it("fails with how to set a token when there is none", async () => {
		const rows = await createPlugin({ projectId: "p", env: {}, keyring: () => null }).whoami({ dryRun: false });
		expect(rows[0]).toMatchObject({ id: "neon:whoami:token", status: "fail" });
	});
});
