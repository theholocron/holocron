import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { tokenLifetime } from "./token-lifetime.js";

const run = (body: unknown) => {
	const { fetch, calls } = stubFetch([{ body }]);
	return { promise: tokenLifetime("tok", { fetch }), calls };
};

describe("tokenLifetime", () => {
	it("returns when the token was made and when it expires, as ISO times", async () => {
		const { promise, calls } = run({ token: { createdAt: 1_700_000_000_000, expiresAt: 1_800_000_000_000 } });
		expect(await promise).toEqual({
			createdAt: new Date(1_700_000_000_000).toISOString(),
			expiresAt: new Date(1_800_000_000_000).toISOString(),
		});
		expect(calls[0]?.url).toContain("/v5/user/tokens/current");
	});

	it("leaves out what Vercel does not give, such as the expiry of a token that never expires", async () => {
		expect(await run({ token: { createdAt: 1_700_000_000_000 } }).promise).toEqual({
			createdAt: new Date(1_700_000_000_000).toISOString(),
		});
	});

	it("leaves out a time that is not a time", async () => {
		expect(await run({ token: { createdAt: 1e20 } }).promise).toEqual({});
	});

	it("is undefined when Vercel describes no token", async () => {
		expect(await run({}).promise).toBeUndefined();
	});

	it("reads the default client when no test overrides are given", async () => {
		await expect(
			tokenLifetime("tok", {
				baseUrl: "http://127.0.0.1:9",
				fetch: async () => Promise.reject(new TypeError("x")),
			})
		).rejects.toThrow();
	});
});
