import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { runGit } from "./run-git.js";

const dirs: string[] = [];
afterEach(() => {
	for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

describe("runGit", () => {
	it("returns trimmed stdout, run in the directory it is given", () => {
		const dir = mkdtempSync(join(tmpdir(), "run-git-"));
		dirs.push(dir);
		runGit(["init", "-q"], dir);
		expect(runGit(["rev-parse", "--is-inside-work-tree"], dir)).toBe("true");
	});

	it("adds the variables it is given to git's environment for that run", () => {
		const dir = mkdtempSync(join(tmpdir(), "run-git-"));
		dirs.push(dir);
		runGit(["init", "-q"], dir);
		const env = { GIT_CONFIG_COUNT: "1", GIT_CONFIG_KEY_0: "user.name", GIT_CONFIG_VALUE_0: "from-env" };
		expect(runGit(["config", "user.name"], dir, env)).toBe("from-env");
	});

	it("throws when git fails", () => {
		const dir = mkdtempSync(join(tmpdir(), "run-git-"));
		dirs.push(dir);
		expect(() => runGit(["rev-parse", "--verify", "refs/tags/none"], dir)).toThrow();
	});
});
