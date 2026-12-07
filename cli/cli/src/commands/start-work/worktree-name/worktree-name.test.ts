import { describe, expect, it } from "vitest";

import { worktreeName } from "./worktree-name.js";

const SLUG = "a-repo-made-from-the-node-template-fails";

describe("worktreeName", () => {
	it("ends the slug with six hex characters", () => {
		expect(worktreeName(SLUG, "#3103", "a title")).toMatch(new RegExp(`^${SLUG}-[0-9a-f]{6}$`));
	});

	it("gives two issues whose titles start alike two folders", () => {
		const a = worktreeName(SLUG, "#3103", "a repo made from the node template fails lint:unused on lint-staged");
		const b = worktreeName(
			SLUG,
			"#3104",
			"a repo made from the node template fails deploy-docs on a missing react"
		);
		expect(a).not.toBe(b);
	});

	it("gives two issues with the same title two folders", () => {
		expect(worktreeName(SLUG, "#1", "same")).not.toBe(worktreeName(SLUG, "#2", "same"));
	});

	it("gives the same issue and title the same folder, whichever way the issue is written", () => {
		const first = worktreeName(SLUG, "#3103", "a title");
		expect(worktreeName(SLUG, "3103", "a title")).toBe(first);
		expect(worktreeName(SLUG, "theholocron/holocron#3103", "a title")).toBe(first);
	});

	it("takes a tracker's own key whole when it has no number form", () => {
		expect(worktreeName("x", " ENG-42 ", "t")).toBe(worktreeName("x", "ENG-42", "t"));
		expect(worktreeName("x", "ENG-42", "t")).not.toBe(worktreeName("x", "ENG-43", "t"));
		expect(worktreeName("x", "!!", "t")).toMatch(/^x-[0-9a-f]{6}$/);
	});
});
