import { describe, expect, it } from "vitest";

import { AuthError, findBaseUrl, resolveBaseUrl, resolveToken, tokens } from "./auth.js";

describe("resolveToken", () => {
	it("uses the explicit CLI token first", () => {
		expect(
			resolveToken({
				cliToken: "key_cli",
				env: { HOLOCRON_BETTER_AUTH_API_KEY: "key_env", BETTER_AUTH_API_KEY: "key_native" },
			})
		).toBe("key_cli");
	});

	it("prefers HOLOCRON_BETTER_AUTH_API_KEY over BETTER_AUTH_API_KEY", () => {
		expect(
			resolveToken({ env: { HOLOCRON_BETTER_AUTH_API_KEY: "key_env", BETTER_AUTH_API_KEY: "key_native" } })
		).toBe("key_env");
	});

	it("falls back to BETTER_AUTH_API_KEY when only it is set", () => {
		expect(resolveToken({ env: { BETTER_AUTH_API_KEY: "key_native" } })).toBe("key_native");
	});

	it("never reads BETTER_AUTH_SECRET: it signs sessions and is not a credential", () => {
		expect(() => resolveToken({ env: { BETTER_AUTH_SECRET: "signing-secret" }, keyring: () => null })).toThrow(
			AuthError
		);
	});

	it("throws AuthError with a helpful message when nothing is set", () => {
		expect(() => resolveToken({ env: {}, keyring: () => null })).toThrow(/HOLOCRON_BETTER_AUTH_API_KEY/);
	});

	it("declares its token for doctor secrets", () => {
		expect(tokens).toHaveLength(1);
		expect(tokens[0]).toMatchObject({ envName: "HOLOCRON_BETTER_AUTH_API_KEY", keyringKey: "better-auth" });
	});
});

describe("the application's address", () => {
	it("takes the baseUrl option before the environment", () => {
		expect(
			findBaseUrl({ baseUrl: "https://opt.example.com", env: { BETTER_AUTH_URL: "https://env.example.com" } })
		).toBe("https://opt.example.com");
	});

	it("prefers HOLOCRON_BETTER_AUTH_URL over BETTER_AUTH_URL", () => {
		expect(
			findBaseUrl({
				env: {
					HOLOCRON_BETTER_AUTH_URL: "https://holocron.example.com",
					BETTER_AUTH_URL: "https://native.example.com",
				},
			})
		).toBe("https://holocron.example.com");
	});

	it("falls back to BETTER_AUTH_URL", () => {
		expect(findBaseUrl({ env: { BETTER_AUTH_URL: "https://native.example.com" } })).toBe(
			"https://native.example.com"
		);
	});

	it("is undefined when none is set, and resolveBaseUrl throws AuthError naming the variables", () => {
		expect(findBaseUrl({ env: {} })).toBeUndefined();
		expect(() => resolveBaseUrl({ env: {} })).toThrow(AuthError);
		expect(() => resolveBaseUrl({ env: {} })).toThrow(/BETTER_AUTH_URL/);
		expect(resolveBaseUrl({ baseUrl: "https://a.example.com" })).toBe("https://a.example.com");
	});
});
