import { describe, expect, it } from "vitest";

import { projectSlug, resolveTarget } from "./target.js";

describe("resolveTarget", () => {
	it("reads owner/name from repo", () => {
		expect(resolveTarget({ repo: "theholocron/holocron" })).toEqual({
			vcs: "gh",
			owner: "theholocron",
			repo: "holocron",
		});
	});

	it("takes a bare repo name with the active org", () => {
		expect(resolveTarget({ repo: "holocron", org: "theholocron" })).toEqual({
			vcs: "gh",
			owner: "theholocron",
			repo: "holocron",
		});
	});

	it("lets owner and vcs override", () => {
		expect(resolveTarget({ repo: "a/b", owner: "other", vcs: "bb" })).toEqual({
			vcs: "bb",
			owner: "other",
			repo: "b",
		});
	});

	it("answers undefined without an owner or a repo", () => {
		expect(resolveTarget({ repo: "holocron" })).toBeUndefined();
		expect(resolveTarget({ org: "theholocron" })).toBeUndefined();
	});
});

describe("projectSlug", () => {
	it("joins vcs, owner and repo", () => {
		expect(projectSlug({ vcs: "gh", owner: "o", repo: "r" })).toBe("gh/o/r");
	});
});
