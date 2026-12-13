import { describe, expect, it } from "vitest";

import { AuthError, resolveToken } from "./index.js";

describe("resolveToken", () => {
	it("prefers HOLOCRON_FULLSTORY_TOKEN over the bare FULLSTORY_API_KEY", () => {
		expect(
			resolveToken({ env: { HOLOCRON_FULLSTORY_TOKEN: "a", FULLSTORY_API_KEY: "b" }, keyring: () => null })
		).toBe("a");
	});

	it("falls back to FULLSTORY_API_KEY", () => {
		expect(resolveToken({ env: { FULLSTORY_API_KEY: "b" }, keyring: () => null })).toBe("b");
	});

	it("names FullStory and the env var when there is no key", () => {
		const err = (() => {
			try {
				resolveToken({ env: {}, keyring: () => null });
			} catch (e) {
				return e;
			}
		})();
		expect(err).toBeInstanceOf(AuthError);
		expect((err as AuthError).message).toMatch(/HOLOCRON_FULLSTORY_TOKEN/);
	});
});
