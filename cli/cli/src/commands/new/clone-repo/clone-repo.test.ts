import { describe, expect, it } from "vitest";

import type { NewExecOptions } from "../new.type.js";
import { cloneRepo } from "./clone-repo.js";

const TOKEN = "ghp_secret_token_value";

function run(cloneUrl = "https://github.com/acme/my-tool.git") {
	const calls: Array<{ cmd: string; args: string[]; opts: NewExecOptions }> = [];
	cloneRepo({
		cloneUrl,
		repoDir: "/work/my-tool",
		cwd: "/work",
		token: TOKEN,
		exec: (cmd, args, opts) => calls.push({ cmd, args, opts }),
	});
	return calls;
}

describe("cloneRepo", () => {
	it("clones the plain URL into the folder, from the working directory", () => {
		const clone = run()[0]!;
		expect(clone.cmd).toBe("git");
		expect(clone.args).toEqual(["clone", "https://github.com/acme/my-tool.git", "/work/my-tool"]);
		expect(clone.opts.cwd).toBe("/work");
	});

	it("hands the token to git through the child's environment and a credential helper, with a clean environment", () => {
		const clone = run()[0]!;
		expect(clone.opts.cleanEnv).toBe(true);
		expect(clone.opts.env).toMatchObject({
			HOLOCRON_CLONE_TOKEN: TOKEN,
			GIT_TERMINAL_PROMPT: "0",
			GIT_CONFIG_COUNT: "2",
			GIT_CONFIG_KEY_0: "credential.helper",
			GIT_CONFIG_VALUE_0: "",
			GIT_CONFIG_KEY_1: "credential.helper",
		});
		expect(clone.opts.env?.["GIT_CONFIG_VALUE_1"]).toContain("$HOLOCRON_CLONE_TOKEN");
	});

	it("puts the token in no argument, no URL and no configuration value", () => {
		const calls = run();
		for (const call of calls) expect(JSON.stringify([call.cmd, call.args])).not.toContain(TOKEN);
		const env = calls[0]!.opts.env ?? {};
		const holders = Object.entries(env).filter(([, value]) => value.includes(TOKEN));
		expect(holders.map(([key]) => key)).toEqual(["HOLOCRON_CLONE_TOKEN"]);
	});

	it("strips credentials the provider put in the URL, and sets origin to the plain URL afterwards", () => {
		const calls = run("https://user:pw@github.com/acme/my-tool.git");
		expect(calls[0]!.args[1]).toBe("https://github.com/acme/my-tool.git");
		expect(calls[1]).toMatchObject({
			cmd: "git",
			args: ["remote", "set-url", "origin", "https://github.com/acme/my-tool.git"],
		});
		expect(calls[1]!.opts.cwd).toBe("/work/my-tool");
		expect(calls[1]!.opts.env).toBeUndefined();
	});

	it("checks the clone has a commit, in the clone", () => {
		const calls = run();
		expect(calls[2]).toMatchObject({ cmd: "git", args: ["cat-file", "-e", "HEAD"] });
		expect(calls[2]!.opts.cwd).toBe("/work/my-tool");
	});

	it("fails on a clone with no commit, before anything is renamed (#3064)", () => {
		const err = (() => {
			try {
				cloneRepo({
					cloneUrl: "https://github.com/acme/my-tool.git",
					repoDir: "/work/my-tool",
					cwd: "/work",
					token: TOKEN,
					exec: (_cmd, args) => {
						if (args[0] === "cat-file") throw new Error("fatal: Not a valid object name HEAD");
					},
				});
			} catch (e) {
				return e;
			}
		})();
		expect(err).toBeInstanceOf(Error);
		expect((err as Error).message).toMatch(/no commit/);
		expect((err as Error).message).toMatch(/not copied the template/);
	});
});
