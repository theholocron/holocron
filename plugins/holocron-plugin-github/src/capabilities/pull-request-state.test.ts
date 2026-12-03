import { ProviderApiError } from "@theholocron/cli";
import type {
	GitHubCheckRun,
	GitHubClient,
	GitHubPullRequest,
	GitHubPullRequestReview,
} from "@theholocron/github-client";
import { describe, expect, it, vi } from "vitest";

import { readPullRequestState } from "./pull-request-state.js";

const PULL: GitHubPullRequest = {
	number: 7,
	title: "feat: a thing",
	body: "Adds a thing.",
	state: "open",
	merged_at: null,
	html_url: "https://github.com/acme/widgets/pull/7",
	head: { ref: "feat/a", sha: "abc1234567" },
	draft: false,
	created_at: "2026-11-05T12:00:00Z",
	user: { login: "luke", type: "User" },
	base: { ref: "alpha" },
	requested_reviewers: [{ login: "leia" }],
	mergeable_state: "blocked",
};

const check = (over: Partial<GitHubCheckRun>): GitHubCheckRun => ({
	id: 1,
	name: "ci / Required checks",
	head_sha: "abc1234567",
	status: "completed",
	conclusion: "success",
	html_url: "https://example.test/c/1",
	...over,
});

const review = (login: string, state: string): GitHubPullRequestReview => ({
	id: 1,
	html_url: "https://example.test/r",
	state,
	user: { login },
});

function client(
	pull: Partial<GitHubPullRequest>,
	reviews: GitHubPullRequestReview[] = [],
	checks: GitHubCheckRun[] = []
) {
	const c = {
		pulls: { getPullRequest: vi.fn(async () => ({ ...PULL, ...pull })), listReviews: vi.fn(async () => reviews) },
		checks: { listCheckRunsForRef: vi.fn(async () => checks) },
		statuses: { listCommitStatuses: vi.fn(async () => []) },
	};
	return { c: c as unknown as GitHubClient, calls: c };
}

const read = (c: GitHubClient, required?: { expected: string[]; statuses: string[] }) =>
	readPullRequestState(c, "acme/widgets", 7, required);

describe("readPullRequestState", () => {
	it("maps an open pull request with its reviews and the aggregate", async () => {
		const { c } = client({}, [], [check({})]);
		expect(await read(c)).toEqual({
			repo: "acme/widgets",
			number: 7,
			title: "feat: a thing",
			body: "Adds a thing.",
			url: "https://github.com/acme/widgets/pull/7",
			author: "luke",
			authorIsBot: false,
			draft: false,
			merged: false,
			closed: false,
			createdAt: "2026-11-05T12:00:00Z",
			base: "alpha",
			requestedReviewers: ["leia"],
			review: "review_required",
			ci: "passing",
			mergeable: "clean",
		});
	});

	it("reads a closed pull request with one request, and carries when it closed", async () => {
		const { c, calls } = client({
			state: "closed",
			merged_at: "2026-11-06T00:00:00Z",
			closed_at: "2026-11-06T00:00:00Z",
		});
		const state = await read(c);
		expect(state).toMatchObject({
			closed: true,
			merged: true,
			closedAt: "2026-11-06T00:00:00Z",
			ci: "none",
			review: "review_required",
		});
		expect(calls.pulls.listReviews).not.toHaveBeenCalled();
		expect(calls.checks.listCheckRunsForRef).not.toHaveBeenCalled();
	});

	it("is undefined for a pull request GitHub does not have, and throws anything else", async () => {
		const { c, calls } = client({});
		calls.pulls.getPullRequest.mockRejectedValueOnce(new ProviderApiError("Not Found", 404, "{}"));
		expect(await read(c)).toBeUndefined();
		calls.pulls.getPullRequest.mockRejectedValueOnce(new ProviderApiError("Forbidden", 403, "{}"));
		await expect(read(c)).rejects.toThrow("Forbidden");
		calls.pulls.getPullRequest.mockRejectedValueOnce(new Error("boom"));
		await expect(read(c)).rejects.toThrow("boom");
	});

	it("counts the latest verdict of each reviewer: a change request wins, then an approval", async () => {
		const requested = { requested_reviewers: [] };
		const changes = client(requested, [
			review("a", "APPROVED"),
			review("b", "CHANGES_REQUESTED"),
			review("c", "COMMENTED"),
		]);
		expect((await read(changes.c))?.review).toBe("changes_requested");
		const approved = client(requested, [review("a", "CHANGES_REQUESTED"), review("a", "APPROVED")]);
		expect((await read(approved.c))?.review).toBe("approved");
		const dismissed = client(requested, [review("a", "APPROVED"), { ...review("a", "DISMISSED") }]);
		expect((await read(dismissed.c))?.review).toBe("none");
		const anonymous = client(requested, [{ id: 1, html_url: "u", state: "APPROVED", user: null } as never]);
		expect((await read(anonymous.c))?.review).toBe("none");
	});

	it("reads the aggregate's states", async () => {
		const ci = async (runs: GitHubCheckRun[]) => (await read(client({}, [], runs).c))?.ci;
		expect(await ci([])).toBe("none");
		expect(await ci([check({ status: "in_progress", conclusion: null })])).toBe("pending");
		expect(await ci([check({ conclusion: "failure" })])).toBe("failing");
	});

	it("reads the required checks instead when the repo posts no aggregate", async () => {
		const required = { expected: ["typecheck"], statuses: [] };
		const ok = client({}, [], [check({ name: "typecheck / Run" })]);
		expect((await read(ok.c, required))?.ci).toBe("passing");
		expect(ok.calls.statuses.listCommitStatuses).not.toHaveBeenCalled();
		const bad = client({}, [], [check({ name: "typecheck / Run", conclusion: "failure" })]);
		expect((await read(bad.c, required))?.ci).toBe("failing");
	});

	it("maps mergeability, a bot author, a draft and what GitHub leaves out", async () => {
		const conflict = await read(
			client({ mergeable_state: "dirty", draft: true, user: { login: "dependabot", type: "Bot" } }).c
		);
		expect(conflict).toMatchObject({
			mergeable: "conflicting",
			draft: true,
			author: "dependabot",
			authorIsBot: true,
		});
		expect((await read(client({ mergeable_state: "unknown" }).c))?.mergeable).toBe("unknown");
		const bare = await read(
			client({
				mergeable_state: undefined,
				body: null,
				user: undefined,
				base: undefined,
				created_at: undefined,
				draft: undefined,
				requested_reviewers: undefined,
			}).c
		);
		expect(bare).toMatchObject({
			mergeable: "unknown",
			body: "",
			author: "unknown",
			base: "",
			createdAt: "1970-01-01T00:00:00.000Z",
			draft: false,
			requestedReviewers: [],
			review: "none",
		});
	});
});
