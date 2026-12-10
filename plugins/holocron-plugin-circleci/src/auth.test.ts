import { describe, expect, it } from "vitest";

import { AuthError, resolveToken, tokens } from "./auth.js";

const noKeyring = () => null;

describe("resolveToken", () => {
	it("prefers --token over env vars and the keyring", () => {
		expect(
			resolveToken({
				cliToken: "flag",
				env: { HOLOCRON_CIRCLECI_TOKEN: "hlc", CIRCLECI_TOKEN: "vendor" },
				keyring: () => "kr",
			})
		).toBe("flag");
	});

	it("prefers HOLOCRON_CIRCLECI_TOKEN over CIRCLECI_TOKEN", () => {
		expect(
			resolveToken({ env: { HOLOCRON_CIRCLECI_TOKEN: "hlc", CIRCLECI_TOKEN: "vendor" }, keyring: noKeyring })
		).toBe("hlc");
	});

	it("falls back to CIRCLECI_TOKEN, then the keyring", () => {
		expect(resolveToken({ env: { CIRCLECI_TOKEN: "vendor" }, keyring: noKeyring })).toBe("vendor");
		expect(resolveToken({ env: {}, keyring: (p) => (p === "circleci" ? "kr" : null) })).toBe("kr");
	});

	it("throws an AuthError that names the variables and the command", () => {
		const err = (() => {
			try {
				resolveToken({ env: {}, keyring: noKeyring });
			} catch (e) {
				return e;
			}
		})();
		expect(err).toBeInstanceOf(AuthError);
		expect((err as Error).message).toMatch(/HOLOCRON_CIRCLECI_TOKEN/);
		expect((err as Error).message).toMatch(/holocron new token circleci/);
	});
});

describe("tokens", () => {
	it("declares the one token, optional, held in the dev and ci layers", () => {
		expect(tokens).toEqual([
			{
				envName: "HOLOCRON_CIRCLECI_TOKEN",
				vendorEnvName: "CIRCLECI_TOKEN",
				keyringKey: "circleci",
				optional: true,
				expect: { layers: ["dev", "ci"] },
			},
		]);
	});
});
