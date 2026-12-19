import { describe, expect, it } from "vitest";

import { commitBump } from "./commit-bump.js";

describe("commitBump", () => {
	it.each([
		["feat: add a thing", "minor"],
		["feat(cli): ✨ add a thing", "minor"],
		["fix(vercel): 🐛 repair it", "patch"],
		["perf: faster", "patch"],
		["refactor(config): tidy", "patch"],
		["chore(deps): bump x", "patch"],
	])("%s releases a %s", (subject, bump) => {
		expect(commitBump(subject, "")).toBe(bump);
	});

	it.each([
		["chore: housekeeping"],
		["docs: words"],
		["ci: workflow"],
		["test: more"],
		["chore(release): 1.0.0 [skip ci]"],
		["a plain sentence"],
		["Merge pull request #1"],
	])("%s releases nothing", (subject) => {
		expect(commitBump(subject, "")).toBeUndefined();
	});

	it("reads a bang as a major, on any type", () => {
		expect(commitBump("feat(api)!: drop it", "")).toBe("major");
		expect(commitBump("chore!: drop it", "")).toBe("major");
	});

	it("reads a BREAKING CHANGE line of the body as a major", () => {
		expect(commitBump("fix: x", "text\n\nBREAKING CHANGE: it moved")).toBe("major");
		expect(commitBump("fix: x", "BREAKING-CHANGE: it moved")).toBe("major");
	});

	it("does not read a mention of the words mid-line as breaking", () => {
		expect(commitBump("fix: x", "this is not a BREAKING CHANGE: really")).toBe("patch");
	});
});
