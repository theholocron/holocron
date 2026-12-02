import { describe, expect, it } from "vitest";

import { planPullRequestPost } from "./plan-pull-request-post.js";

const RENDERED = {
	title: "holocron#1: t",
	body: "**[o/r#1](u)**\nby luke into `alpha`, opened 3 days ago\nStatus: waiting on review",
	tag: "in review" as const,
};
const POST = { url: "u", title: RENDERED.title, state: "in review" };

describe("planPullRequestPost", () => {
	it("has nothing to do for a post that matches, apart from the age", () => {
		const firstBody = RENDERED.body.replace("3 days ago", "just now");
		expect(planPullRequestPost({ rendered: RENDERED, closed: false, post: POST, firstBody }).steps).toEqual([]);
		const hours = RENDERED.body.replace("3 days ago", "5 hours ago");
		expect(planPullRequestPost({ rendered: RENDERED, closed: false, post: POST, firstBody: hours }).steps).toEqual(
			[]
		);
	});

	it("sets a tag back and names the old one", () => {
		const plan = planPullRequestPost({ rendered: RENDERED, closed: false, post: { ...POST, state: "ready" } });
		expect(plan.steps).toEqual(["tag set back to `in review` (was `ready`)"]);
		expect(plan.patch).toEqual({ state: "in review" });
	});

	it("sets the tag of a post with none", () => {
		const { state: _state, ...bare } = POST;
		expect(planPullRequestPost({ rendered: RENDERED, closed: false, post: bare }).steps).toEqual([
			"tag set to `in review`",
		]);
	});

	it("fixes a title, but not one the provider does not report", () => {
		const post = { ...POST, title: "old" };
		expect(planPullRequestPost({ rendered: RENDERED, closed: false, post }).patch).toEqual({
			title: RENDERED.title,
		});
		const { title: _title, ...untitled } = POST;
		expect(planPullRequestPost({ rendered: RENDERED, closed: false, post: untitled }).steps).toEqual([]);
	});

	it("rewrites a first message that differs, but not one that is only cut short, nor one it could not read", () => {
		expect(
			planPullRequestPost({ rendered: RENDERED, closed: false, post: POST, firstBody: "other" }).patch
		).toEqual({
			body: RENDERED.body,
		});
		const cut = `${RENDERED.body.slice(0, 30)}…`;
		expect(planPullRequestPost({ rendered: RENDERED, closed: false, post: POST, firstBody: cut }).steps).toEqual(
			[]
		);
		expect(planPullRequestPost({ rendered: RENDERED, closed: false, post: POST }).steps).toEqual([]);
	});

	it("archives the post of a finished pull request and opens an open one's again", () => {
		expect(planPullRequestPost({ rendered: RENDERED, closed: true, post: POST }).patch).toEqual({ closed: true });
		expect(
			planPullRequestPost({ rendered: RENDERED, closed: false, post: { ...POST, closed: true } }).steps
		).toEqual(["opened again"]);
		expect(
			planPullRequestPost({ rendered: RENDERED, closed: true, post: { ...POST, closed: true } }).steps
		).toEqual([]);
	});
});
