import { describe, expect, it } from "vitest";

import { runGit } from "./run-git.js";

describe("runGit", () => {
	it("returns git's output", () => {
		expect(runGit(process.cwd(), ["rev-parse", "--is-inside-work-tree"]).trim()).toBe("true");
	});

	it("throws when git fails", () => {
		expect(() => runGit(process.cwd(), ["rev-parse", "no-such-rev-xyz"])).toThrow();
	});
});
