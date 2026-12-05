import { describe, expect, it } from "vitest";

import { withoutTokens } from "./without-tokens.js";

describe("withoutTokens", () => {
	it("drops the GitHub, Holocron and 1Password credential variables", () => {
		const env = {
			GITHUB_TOKEN: "a",
			GH_TOKEN: "b",
			HOLOCRON_ADMIN_TOKEN: "c",
			HOLOCRON_ORG_TOKEN: "d",
			HOLOCRON_DEPLOY_TOKEN: "e",
			HOLOCRON_TEMPLATES_TOKEN: "f",
			OP_SERVICE_ACCOUNT_TOKEN: "g",
			GITHUB_APP_PRIVATE_KEY: "h",
			HOLOCRON_WEBHOOK_SECRET: "i",
		};
		expect(withoutTokens(env)).toEqual({});
	});

	it("keeps everything else, including names that only look similar", () => {
		const env = {
			PATH: "/usr/bin",
			HOME: "/home/x",
			HTTPS_PROXY: "http://proxy",
			NPM_CONFIG_REGISTRY: "https://registry.example",
			GITHUB_REPOSITORY: "theholocron/holocron",
			HOLOCRON_ENVIRONMENT: "development",
			HOLOCRON_KEYRING: "x",
			TOKEN_COUNT: "3",
			MY_GITHUB_TOKEN: "kept: not one of the prefixes",
		};
		expect(withoutTokens(env)).toEqual(env);
	});

	it("does not change the object it is given", () => {
		const env = { GITHUB_TOKEN: "a", PATH: "/usr/bin" };
		withoutTokens(env);
		expect(env).toEqual({ GITHUB_TOKEN: "a", PATH: "/usr/bin" });
	});
});
