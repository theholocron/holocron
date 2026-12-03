import { describe, expect, it } from "vitest";

import { gitAuthEnv } from "./git-auth-env.js";

const header = (token: string) => `Authorization: basic ${Buffer.from(`x-access-token:${token}`).toString("base64")}`;

describe("gitAuthEnv", () => {
	it("sets one extra header through git's environment config and stops git from prompting", () => {
		expect(gitAuthEnv("tok", {})).toEqual({
			GIT_CONFIG_COUNT: "1",
			GIT_CONFIG_KEY_0: "http.extraheader",
			GIT_CONFIG_VALUE_0: header("tok"),
			GIT_TERMINAL_PROMPT: "0",
		});
	});

	it("takes the next index when the environment already carries config entries", () => {
		const env = gitAuthEnv("tok", { GIT_CONFIG_COUNT: "2" });
		expect(env).toMatchObject({
			GIT_CONFIG_COUNT: "3",
			GIT_CONFIG_KEY_2: "http.extraheader",
			GIT_CONFIG_VALUE_2: header("tok"),
		});
		expect(env).not.toHaveProperty("GIT_CONFIG_KEY_0");
	});

	it("treats a count that is not a number as none", () => {
		expect(gitAuthEnv("tok", { GIT_CONFIG_COUNT: "x" })).toMatchObject({ GIT_CONFIG_COUNT: "1" });
	});

	it("reads process.env when no base is given", () => {
		expect(gitAuthEnv("tok")).toHaveProperty("GIT_CONFIG_COUNT");
	});

	it("keeps the token out of the values git would print", () => {
		expect(JSON.stringify(gitAuthEnv("s3cret-token", {}))).not.toContain("s3cret-token");
	});
});
