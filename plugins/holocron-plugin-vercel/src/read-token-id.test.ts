import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createPlugin } from "./index.js";
import { readVercelTokenId } from "./read-token-id.js";

describe("readVercelTokenId", () => {
	it("returns the id of the token Vercel describes as the current one", async () => {
		const { fetch, calls } = stubFetch([{ body: { token: { id: "tok_1", name: "ci" } } }]);
		expect(await readVercelTokenId("tok", { fetch })).toBe("tok_1");
		expect(calls[0]?.url).toContain("/v5/user/tokens/current");
	});

	it("is undefined when Vercel describes no token or no id", async () => {
		expect(await readVercelTokenId("tok", { fetch: stubFetch([{ body: {} }]).fetch })).toBeUndefined();
		expect(await readVercelTokenId("tok", { fetch: stubFetch([{ body: { token: {} } }]).fetch })).toBeUndefined();
	});

	it("throws a refusal", async () => {
		const { fetch } = stubFetch([{ status: 403, body: { error: { message: "no" } } }]);
		await expect(readVercelTokenId("tok", { fetch })).rejects.toThrow();
	});

	it("is the plugin's readTokenId, with the plugin's own token", async () => {
		const { fetch, calls } = stubFetch([{ body: { token: { id: "tok_2" } } }]);
		const plugin = createPlugin({ cliToken: "caller", fetch, env: {} } as never);
		expect(await plugin.readTokenId()).toBe("tok_2");
		expect(JSON.stringify(calls[0])).toContain("Bearer caller");
	});
});
