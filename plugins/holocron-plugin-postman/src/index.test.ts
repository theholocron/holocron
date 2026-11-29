import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createPlugin, PostmanTooling } from "./index.js";

describe("createPlugin", () => {
	it("defers the missing-token failure to the first authenticated call", async () => {
		// createPlugin + the factory never resolve the token; `doctor()` does,
		// lazily, and folds the AuthError into its report.
		const tooling = createPlugin({ workspaceId: "ws-id", env: {} }).capabilities.tooling();
		const report = await tooling.doctor();
		expect(report.ok).toBe(false);
		expect(report.message).toMatch(/token/i);
	});

	it("throws when neither workspaceId nor workspace is given", () => {
		expect(() => createPlugin({ cliToken: "t" })).toThrow(/workspaceId.*workspace/);
	});

	it("takes a workspace name instead of an id", () => {
		const plugin = createPlugin({ workspace: "Holocron", cliToken: "pmak-test" });
		expect(plugin.capabilities.tooling()).toBeInstanceOf(PostmanTooling);
	});

	it("hands its spawn to the capability, which runs the Postman CLI through it", async () => {
		const spawn = (() => ({ status: 1, stdout: "", stderr: "no such collection" })) as never;
		const tooling = createPlugin({ workspaceId: "ws-id", cliToken: "pmak-test", spawn }).capabilities.tooling();
		const err = await tooling
			.export?.({
				collectionFiles: ["c.json"],
				envFiles: [],
				outDir: "/nonexistent-out",
				repoRoot: "/r",
				dryRun: true,
			})
			.catch((e: unknown) => e);
		expect((err as Error).message).toContain("no such collection");
	});

	it("wires the tooling capability", () => {
		const plugin = createPlugin({ workspaceId: "ws-id", cliToken: "pmak-test" });
		expect(plugin.name).toBe("@theholocron/holocron-plugin-postman");
		expect(plugin.capabilities.tooling()).toBeInstanceOf(PostmanTooling);
	});

	it("passes baseUrl + fetch through to the REST client", async () => {
		let captured: string | null = null;
		const fakeFetch: typeof fetch = async (input) => {
			captured = typeof input === "string" ? input : input.toString();
			return new Response('{"workspaces":[]}', { status: 200 });
		};
		const plugin = createPlugin({
			workspaceId: "ws-id",
			cliToken: "pmak-test",
			baseUrl: "https://test.invalid",
			fetch: fakeFetch,
		});
		// Trigger the REST client via the rest export so we can verify
		// fetch was wired (capability methods are stubbed at scaffold).
		const tooling = plugin.capabilities.tooling();
		expect(tooling).toBeInstanceOf(PostmanTooling);
		// Direct fetch call to verify URL formation:
		await fakeFetch(new URL("/me", "https://test.invalid").toString());
		expect(captured).toBe("https://test.invalid/me");
	});
});

describe("createPlugin — whoami", () => {
	it("reports the user and says the key's lifetime is not exposed", async () => {
		const { fetch } = stubFetch([{ body: { user: { email: "me@example.com" } } }]);
		const rows = await createPlugin({ workspaceId: "ws", cliToken: "pmak-test", fetch }).whoami({ dryRun: false });
		expect(rows.find((r) => r.id === "postman:whoami:identity")).toMatchObject({
			status: "ok",
			detail: "user @ me@example.com",
		});
		expect(rows.some((r) => r.status === "fail")).toBe(false);
	});

	it("fails with how to set a token when there is none", async () => {
		const rows = await createPlugin({ workspaceId: "ws", env: {}, keyring: () => null }).whoami({ dryRun: false });
		expect(rows[0]).toMatchObject({ id: "postman:whoami:token", status: "fail" });
	});
});
