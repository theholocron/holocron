import { describe, expect, it } from "vitest";

import { issueTitle } from "./issue-title.js";

describe("issueTitle", () => {
	it("defaults to feat with no scope", () => {
		expect(issueTitle({ title: "Add a thing" })).toEqual({ ok: true, title: "feat: Add a thing" });
	});

	it("uses the note's type and scope", () => {
		expect(issueTitle({ title: "Add a thing", type: "fix", scope: "cli" })).toEqual({
			ok: true,
			title: "fix(cli): Add a thing",
		});
	});

	it("uses a scope with the default type", () => {
		expect(issueTitle({ title: "x", scope: "docs/wiki" })).toEqual({ ok: true, title: "feat(docs/wiki): x" });
	});

	it("leaves a heading that already has a prefix alone", () => {
		for (const title of ["feat: a", "fix(cli): a", "chore!: a", "refactor(core)!: a"]) {
			expect(issueTitle({ title, type: "docs", scope: "x" })).toEqual({ ok: true, title });
		}
	});

	it("does not take a word with a colon for a prefix", () => {
		expect(issueTitle({ title: "Note: a thing" })).toEqual({ ok: true, title: "feat: Note: a thing" });
		expect(issueTitle({ title: "feat:no space" })).toEqual({ ok: true, title: "feat: feat:no space" });
	});

	it("refuses an unknown type, naming the allowed ones", () => {
		const result = issueTitle({ title: "a", type: "feature" });
		expect(result.ok).toBe(false);
		expect((result as { problem: string }).problem).toMatch(/unknown `type: feature`; use one of feat, fix, docs/);
	});

	it("refuses a scope that is not a scope", () => {
		const result = issueTitle({ title: "a", scope: "a b)" });
		expect(result.ok).toBe(false);
		expect((result as { problem: string }).problem).toMatch(/`scope: a b\)` is not a scope/);
	});
});
