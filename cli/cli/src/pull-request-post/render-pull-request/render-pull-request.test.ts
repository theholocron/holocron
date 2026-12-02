import { describe, expect, it } from "vitest";

import type { PullRequestState } from "../pull-request-post.type.js";
import { renderPullRequest } from "./render-pull-request.js";

const NOW = new Date("2026-06-10T12:00:00Z");

const OPEN: PullRequestState = {
	repo: "theholocron/holocron",
	number: 123,
	title: "Add the feed",
	body: "",
	url: "https://github.com/theholocron/holocron/pull/123",
	author: "luke",
	authorIsBot: false,
	draft: false,
	merged: false,
	closed: false,
	createdAt: "2026-06-07T12:00:00Z",
	base: "alpha",
	requestedReviewers: [],
	review: "none",
	ci: "pending",
	mergeable: "clean",
};

describe("renderPullRequest", () => {
	it("titles the post with the repository name, without the owner, then the title", () => {
		expect(renderPullRequest(OPEN, NOW).title).toBe("holocron#123: Add the feed");
	});

	it("cuts a long title to 100 characters", () => {
		const { title } = renderPullRequest({ ...OPEN, title: "x".repeat(300) }, NOW);
		expect(title).toHaveLength(100);
		expect(title.endsWith("…")).toBe(true);
	});

	it("leaves a title of exactly 100 characters alone", () => {
		const prefix = "holocron#123: ";
		const { title } = renderPullRequest({ ...OPEN, title: "x".repeat(100 - prefix.length) }, NOW);
		expect(title).toHaveLength(100);
		expect(title.endsWith("…")).toBe(false);
	});

	it("links the pull request without repeating its title, shows the age and has no footer", () => {
		const { body } = renderPullRequest(OPEN, NOW);
		expect(body).toContain("**[theholocron/holocron#123](https://github.com/theholocron/holocron/pull/123)**");
		expect(body).not.toContain("Add the feed");
		expect(body).toContain("by luke into `alpha`, opened 3 days ago");
		expect(body).not.toContain("-# sync");
	});

	it("names who was asked to review", () => {
		const { body } = renderPullRequest({ ...OPEN, requestedReviewers: ["leia", "han"] }, NOW);
		expect(body).toContain("Status: waiting on review from leia, han");
	});

	it("says waiting on review when nobody was asked", () => {
		expect(renderPullRequest(OPEN, NOW).body).toContain("Status: waiting on review\n");
	});

	it("says approved and changes requested", () => {
		expect(renderPullRequest({ ...OPEN, review: "approved" }, NOW).body).toContain("Status: approved");
		expect(renderPullRequest({ ...OPEN, review: "changes_requested" }, NOW).body).toContain(
			"Status: changes requested"
		);
	});

	it("marks a bot author", () => {
		expect(renderPullRequest({ ...OPEN, author: "dependabot[bot]", authorIsBot: true }, NOW).body).toContain(
			"by dependabot[bot] (bot) into"
		);
	});

	it("says draft, merged and closed", () => {
		expect(renderPullRequest({ ...OPEN, draft: true }, NOW).body).toContain("Status: draft");
		expect(renderPullRequest({ ...OPEN, merged: true, closed: true }, NOW).body).toContain("Status: merged");
		expect(renderPullRequest({ ...OPEN, closed: true }, NOW).body).toContain("Status: closed");
	});

	it.each([
		["passing", "CI: passing"],
		["failing", "CI: failing"],
		["pending", "CI: running"],
		["none", "CI: no result yet"],
	] as const)("shows ci %s", (ci, text) => {
		expect(renderPullRequest({ ...OPEN, ci }, NOW).body).toContain(text);
	});

	it("says it conflicts with its base, and only then", () => {
		expect(renderPullRequest({ ...OPEN, mergeable: "conflicting" }, NOW).body).toContain("Conflicts with `alpha`");
		expect(renderPullRequest(OPEN, NOW).body).not.toContain("Conflicts");
	});

	it("puts the description after the status lines, without Sourcery's part", () => {
		const { body } = renderPullRequest(
			{
				...OPEN,
				body: "Adds the feed.\n\n<!-- This is an auto-generated description by sourcery-ai. -->\n## Summary by Sourcery\n- x",
			},
			NOW
		);
		expect(body.endsWith("CI: running\n\nAdds the feed.")).toBe(true);
		expect(body).not.toContain("Sourcery");
	});

	it("ends at the status lines when the description is empty or only Sourcery's", () => {
		const bare = renderPullRequest(OPEN, NOW).body;
		expect(bare.endsWith("CI: running")).toBe(true);
		expect(renderPullRequest({ ...OPEN, body: "@sourcery-ai summary" }, NOW).body).toBe(bare);
	});

	it("returns the tag", () => {
		expect(renderPullRequest({ ...OPEN, review: "approved", ci: "passing" }, NOW).tag).toBe("ready");
	});

	it("handles a repo with no owner", () => {
		expect(renderPullRequest({ ...OPEN, repo: "holocron" }, NOW).title).toBe("holocron#123: Add the feed");
	});
});
