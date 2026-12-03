import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { tokenLifetime } from "./token-lifetime.js";

describe("tokenLifetime", () => {
	it("reads when the token was made and when it expires", async () => {
		const { fetch, calls } = stubFetch([{ body: { token: { createdAt: 0, expiresAt: 86_400_000 } } }]);
		const lifetime = await tokenLifetime("v-tok", { fetch });
		expect(lifetime).toEqual({ createdAt: "1970-01-01T00:00:00.000Z", expiresAt: "1970-01-02T00:00:00.000Z" });
		expect(calls[0]?.url).toContain("/v5/user/tokens/current");
		expect(calls[0]?.headers.authorization).toBe("Bearer v-tok");
	});

	it("leaves out a time Vercel does not give", async () => {
		const { fetch } = stubFetch([{ body: { token: { createdAt: 0 } } }]);
		expect(await tokenLifetime("v-tok", { fetch })).toEqual({ createdAt: "1970-01-01T00:00:00.000Z" });
	});

	it("is undefined when Vercel describes no token", async () => {
		const { fetch } = stubFetch([{ body: {} }]);
		expect(await tokenLifetime("v-tok", { fetch })).toBeUndefined();
	});

	it.each([401, 403])("is undefined for a %i, a token that cannot read itself", async (status) => {
		const { fetch } = stubFetch([{ status, body: { error: { message: "no" } } }]);
		expect(await tokenLifetime("v-tok", { fetch })).toBeUndefined();
	});

	it("throws any other failure", async () => {
		const { fetch } = stubFetch([{ status: 500, body: {} }]);
		await expect(tokenLifetime("v-tok", { fetch })).rejects.toThrow();
	});
});
