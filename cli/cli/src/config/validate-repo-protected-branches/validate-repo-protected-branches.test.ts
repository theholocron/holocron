import { describe, expect, it } from "vitest";

import { validateRepoProtectedBranches } from "./validate-repo-protected-branches.js";

const bad = (value: unknown, defaultBranch?: string) => () =>
	validateRepoProtectedBranches(value as string[], defaultBranch);

describe("validateRepoProtectedBranches", () => {
	it("accepts nothing, an empty list and plain names", () => {
		expect(() => validateRepoProtectedBranches(undefined)).not.toThrow();
		expect(() => validateRepoProtectedBranches([])).not.toThrow();
		expect(() => validateRepoProtectedBranches(["alpha", "release/5.0.0", "v2.x"], "main")).not.toThrow();
	});

	it("refuses what is not a list of names", () => {
		expect(bad("alpha")).toThrow(/must be a list of branch names/);
		expect(bad([1])).toThrow(/protectedBranches\[0\]` must be a branch name/);
		expect(bad([""])).toThrow(/must be a branch name/);
	});

	it.each(["refs/heads/alpha", "~DEFAULT_BRANCH", "~ALL"])("refuses the ref or keyword %s", (name) => {
		expect(bad([name])).toThrow(/not a ref or a ruleset keyword/);
	});

	it.each(["rel*", "a b", "a?", "a[1]", "a:b", "a^", "a\\b"])(
		"refuses %j (a wildcard or a forbidden character)",
		(name) => {
			expect(bad([name])).toThrow(/a space, a wildcard or a character git refuses/);
		}
	);

	it.each(["/a", "a/", "a.", "a.lock", "-a", "a..b", "a//b", "a@{b"])(
		"refuses the name %j git does not allow",
		(name) => {
			expect(bad([name])).toThrow(/git does not allow that branch name/);
		}
	);

	it("refuses the default branch and a name given twice", () => {
		expect(bad(["main"], "main")).toThrow(/is the default branch/);
		expect(bad(["alpha", "alpha"])).toThrow(/is listed twice/);
		expect(() => validateRepoProtectedBranches(["alpha", "Alpha"])).not.toThrow();
	});
});
