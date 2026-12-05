import { describe, expect, it } from "vitest";

import { createGitHubClient } from "../index.js";
import { REPO, stubFetch, TOKEN } from "../test-helpers.js";

const RAW_PR = {
	number: 42,
	title: "fix: something",
	state: "closed" as const,
	merged_at: "2026-08-28T00:00:00Z",
	html_url: "https://github.com/theholocron/test-repo/pull/42",
	head: { ref: "fix/something", sha: "abc1234" },
};

describe("pulls.getPullRequest", () => {
	it("GETs /repos/{owner}/{name}/pulls/{number}", async () => {
		const { fetch, calls } = stubFetch([{ body: RAW_PR }]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		const result = await client.pulls.getPullRequest(REPO, 42);
		expect(calls[0]?.method).toBe("GET");
		expect(calls[0]?.url).toContain("/repos/theholocron/test-repo/pulls/42");
		expect(result.number).toBe(42);
		expect(result.title).toBe("fix: something");
		expect(result.state).toBe("closed");
		expect(result.merged_at).toBe("2026-08-28T00:00:00Z");
		expect(result.head.ref).toBe("fix/something");
	});
});

describe("pulls.listPullRequests", () => {
	it("GETs one state, newest first, with the head sha", async () => {
		const { fetch, calls } = stubFetch([{ body: [RAW_PR] }]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		const result = await client.pulls.listPullRequests(REPO, "closed");
		expect(calls[0]?.url).toContain("/repos/theholocron/test-repo/pulls?state=closed&sort=created&direction=desc");
		expect(calls[0]?.url).toContain("per_page=100&page=1");
		expect(result.map((pr) => pr.head.sha)).toEqual(["abc1234"]);
		expect(calls).toHaveLength(1);
	});

	it("reads the next page while a page comes back full, and stops at the first short one", async () => {
		const full = Array.from({ length: 100 }, (_, i) => ({ ...RAW_PR, number: i + 1 }));
		const { fetch, calls } = stubFetch([{ body: full }, { body: [{ ...RAW_PR, number: 101 }] }]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		const result = await client.pulls.listPullRequests(REPO, "open");
		expect(result).toHaveLength(101);
		expect(calls.map((c) => c.url.match(/&page=(\d+)/)?.[1])).toEqual(["1", "2"]);
	});

	it("stops at the page limit instead of reading forever", async () => {
		const full = Array.from({ length: 100 }, (_, i) => ({ ...RAW_PR, number: i + 1 }));
		const { fetch, calls } = stubFetch(Array.from({ length: 101 }, () => ({ body: full })));
		const client = createGitHubClient({ token: TOKEN, fetch });
		const result = await client.pulls.listPullRequests(REPO, "closed");
		expect(calls).toHaveLength(100);
		expect(result).toHaveLength(10_000);
	});
});

describe("pulls.listCommits", () => {
	it("GETs /repos/{owner}/{name}/pulls/{number}/commits with per_page=100", async () => {
		const commits = [
			{ sha: "abc1234", commit: { message: "feat: 💥 add thing" } },
			{ sha: "def5678", commit: { message: "fix: 🐛 fix thing" } },
		];
		const { fetch, calls } = stubFetch([{ body: commits }]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		const result = await client.pulls.listCommits(REPO, 42);
		expect(calls[0]?.method).toBe("GET");
		expect(calls[0]?.url).toContain("/repos/theholocron/test-repo/pulls/42/commits");
		expect(calls[0]?.url).toContain("per_page=100");
		expect(result).toHaveLength(2);
		expect(result[0]?.sha).toBe("abc1234");
		expect(result[0]?.commit.message).toBe("feat: 💥 add thing");
	});

	it("passes through commit author/committer identity, the linked GitHub account, and parents", async () => {
		const commits = [
			{
				sha: "abc1234",
				commit: {
					message: "feat: add thing\n\nSigned-off-by: Ada Lovelace <ada@example.com>",
					author: { name: "Ada Lovelace", email: "ada@example.com" },
					committer: { name: "Ada Lovelace", email: "ada@example.com" },
				},
				author: { login: "ada", type: "User" as const },
				parents: [{ sha: "parent1" }],
			},
			{
				sha: "merge123",
				commit: {
					message: "Merge pull request #1",
					author: { name: "Ada Lovelace", email: "ada@example.com" },
					committer: { name: "GitHub", email: "noreply@github.com" },
				},
				author: null,
				parents: [{ sha: "parent1" }, { sha: "parent2" }],
			},
		];
		const { fetch } = stubFetch([{ body: commits }]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		const result = await client.pulls.listCommits(REPO, 42);

		expect(result[0]?.commit.author).toEqual({ name: "Ada Lovelace", email: "ada@example.com" });
		expect(result[0]?.commit.committer).toEqual({ name: "Ada Lovelace", email: "ada@example.com" });
		expect(result[0]?.author).toEqual({ login: "ada", type: "User" });
		expect(result[0]?.parents).toEqual([{ sha: "parent1" }]);

		expect(result[1]?.author).toBeNull();
		expect(result[1]?.parents).toHaveLength(2);
	});
});

describe("pulls.listReviews", () => {
	it("GETs /repos/{owner}/{name}/pulls/{number}/reviews with per_page=100", async () => {
		const reviews = [{ id: 1, html_url: "https://example.test/r/1", state: "APPROVED", user: { login: "leia" } }];
		const { fetch, calls } = stubFetch([{ body: reviews }]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		const result = await client.pulls.listReviews(REPO, 42);
		expect(calls[0]?.method).toBe("GET");
		expect(calls[0]?.url).toContain("/repos/theholocron/test-repo/pulls/42/reviews");
		expect(calls[0]?.url).toContain("per_page=100");
		expect(result[0]?.state).toBe("APPROVED");
	});
});

describe("pulls.listFiles", () => {
	it("GETs /repos/{owner}/{name}/pulls/{number}/files with per_page=100", async () => {
		const files = [
			{ filename: "README.md", status: "modified" as const, patch: "@@ -1,2 +1,2 @@\n # Title\n-old\n+new" },
			{ filename: "old-name.ts", status: "renamed" as const, previous_filename: "name.ts" },
		];
		const { fetch, calls } = stubFetch([{ body: files }]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		const result = await client.pulls.listFiles(REPO, 42);
		expect(calls[0]?.method).toBe("GET");
		expect(calls[0]?.url).toContain("/repos/theholocron/test-repo/pulls/42/files");
		expect(calls[0]?.url).toContain("per_page=100");
		expect(result).toHaveLength(2);
		expect(result[0]?.filename).toBe("README.md");
		expect(result[0]?.status).toBe("modified");
		expect(result[0]?.patch).toBe("@@ -1,2 +1,2 @@\n # Title\n-old\n+new");
		expect(result[1]?.previous_filename).toBe("name.ts");
		// Binary files and very large diffs come back with no patch at all.
		expect(result[1]?.patch).toBeUndefined();
	});

	it("reads every page until one comes back short", async () => {
		const page = (start: number, count: number) =>
			Array.from({ length: count }, (_, i) => ({ filename: `f${start + i}.ts`, status: "modified" as const }));
		const { fetch, calls } = stubFetch([{ body: page(0, 100) }, { body: page(100, 100) }, { body: page(200, 7) }]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		const result = await client.pulls.listFiles(REPO, 42);
		expect(calls).toHaveLength(3);
		expect(calls[1]?.url).toContain("page=2");
		expect(calls[2]?.url).toContain("page=3");
		expect(result).toHaveLength(207);
		expect(result[206]?.filename).toBe("f206.ts");
	});

	it("stops at the 3000 files GitHub serves", async () => {
		const full = Array.from({ length: 100 }, (_, i) => ({ filename: `f${i}.ts`, status: "modified" as const }));
		const { fetch, calls } = stubFetch(Array.from({ length: 31 }, () => ({ body: full })));
		const client = createGitHubClient({ token: TOKEN, fetch });
		const result = await client.pulls.listFiles(REPO, 42);
		expect(calls).toHaveLength(30);
		expect(result).toHaveLength(3000);
	});
});

describe("pulls.createReview", () => {
	it("POSTs /repos/{owner}/{name}/pulls/{number}/reviews with the given body", async () => {
		const { fetch, calls } = stubFetch([
			{ body: { id: 99, html_url: "https://github.com/theholocron/test-repo/pull/42#pullrequestreview-99" } },
		]);
		const client = createGitHubClient({ token: TOKEN, fetch });

		const result = await client.pulls.createReview(REPO, 42, {
			commit_id: "abc123",
			body: "2 error(s) found — see inline comments below.",
			event: "COMMENT",
			comments: [{ path: "src/index.ts", line: 12, side: "RIGHT", body: "'x' is defined but never used." }],
		});

		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toContain("/repos/theholocron/test-repo/pulls/42/reviews");
		expect(calls[0]?.body).toEqual({
			commit_id: "abc123",
			body: "2 error(s) found — see inline comments below.",
			event: "COMMENT",
			comments: [{ path: "src/index.ts", line: 12, side: "RIGHT", body: "'x' is defined but never used." }],
		});
		expect(result.id).toBe(99);
		expect(result.html_url).toBe("https://github.com/theholocron/test-repo/pull/42#pullrequestreview-99");
	});

	it("submits a review with no inline comments -- a body-only review", async () => {
		const { fetch, calls } = stubFetch([
			{ body: { id: 100, html_url: "https://github.com/x/y/pull/1#pullrequestreview-100" } },
		]);
		const client = createGitHubClient({ token: TOKEN, fetch });

		await client.pulls.createReview(REPO, 42, {
			commit_id: "abc123",
			body: "All clear.",
			event: "COMMENT",
		});

		const body = calls[0]?.body as { comments?: unknown };
		expect(body.comments).toBeUndefined();
	});
});

describe("pulls.listReviewThreads", () => {
	it("POSTs a GraphQL query to /graphql with owner/name/number variables", async () => {
		const { fetch, calls } = stubFetch([
			{
				body: {
					data: {
						repository: {
							pullRequest: {
								reviewThreads: {
									nodes: [
										{
											id: "PRRT_1",
											isResolved: false,
											path: "src/index.ts",
											line: 12,
											comments: {
												nodes: [
													{
														author: { login: "the-holocron-sentinel[bot]" },
														body: "`no-unused-vars` (line 12): 'x' is defined but never used.",
													},
												],
											},
										},
										{
											id: "PRRT_2",
											isResolved: true,
											path: "README.md",
											line: 3,
											comments: { nodes: [{ author: { login: "octocat" }, body: "looks good" }] },
										},
									],
								},
							},
						},
					},
				},
			},
		]);
		const client = createGitHubClient({ token: TOKEN, fetch });

		const result = await client.pulls.listReviewThreads(REPO, 42);

		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toContain("/graphql");
		const body = calls[0]?.body as { query: string; variables: Record<string, unknown> };
		expect(body.variables).toEqual({ owner: "theholocron", name: "test-repo", number: 42 });
		expect(body.query).toContain("reviewThreads");
		expect(result).toEqual([
			{
				id: "PRRT_1",
				isResolved: false,
				path: "src/index.ts",
				line: 12,
				authorLogin: "the-holocron-sentinel[bot]",
				body: "`no-unused-vars` (line 12): 'x' is defined but never used.",
			},
			{
				id: "PRRT_2",
				isResolved: true,
				path: "README.md",
				line: 3,
				authorLogin: "octocat",
				body: "looks good",
			},
		]);
	});

	it("returns authorLogin/body undefined for a thread with no comments -- shouldn't happen in practice, but doesn't throw", async () => {
		const { fetch } = stubFetch([
			{
				body: {
					data: {
						repository: {
							pullRequest: {
								reviewThreads: {
									nodes: [
										{
											id: "PRRT_3",
											isResolved: false,
											path: null,
											line: null,
											comments: { nodes: [] },
										},
									],
								},
							},
						},
					},
				},
			},
		]);
		const client = createGitHubClient({ token: TOKEN, fetch });

		const result = await client.pulls.listReviewThreads(REPO, 42);

		expect(result[0]?.authorLogin).toBeUndefined();
		expect(result[0]?.body).toBeUndefined();
		expect(result[0]?.path).toBeNull();
		expect(result[0]?.line).toBeNull();
	});

	it("throws when the GraphQL response carries an errors array, even with a 200 status", async () => {
		const { fetch } = stubFetch([
			{ status: 200, body: { errors: [{ message: "Could not resolve to a PullRequest" }] } },
		]);
		const client = createGitHubClient({ token: TOKEN, fetch });

		const err = await client.pulls.listReviewThreads(REPO, 999).catch((e: unknown) => e);
		expect(err).toBeInstanceOf(Error);
		expect((err as Error).message).toContain("Could not resolve to a PullRequest");
	});
});

describe("pulls.resolveReviewThread", () => {
	it("POSTs a GraphQL mutation to /graphql with the given threadId", async () => {
		const { fetch, calls } = stubFetch([
			{ body: { data: { resolveReviewThread: { thread: { id: "PRRT_1", isResolved: true } } } } },
		]);
		const client = createGitHubClient({ token: TOKEN, fetch });

		await client.pulls.resolveReviewThread("PRRT_1");

		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toContain("/graphql");
		const body = calls[0]?.body as { query: string; variables: Record<string, unknown> };
		expect(body.variables).toEqual({ threadId: "PRRT_1" });
		expect(body.query).toContain("resolveReviewThread");
	});
});

describe("pulls.createPullRequest", () => {
	it("POSTs title, head, base, body and draft to /pulls", async () => {
		const { fetch, calls } = stubFetch([
			{ status: 201, body: { ...RAW_PR, state: "open", merged_at: null, node_id: "PR_1" } },
		]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		const result = await client.pulls.createPullRequest(REPO, {
			title: "feat: x",
			head: "feat/1-x",
			base: "alpha",
			body: "Refs #1",
			draft: true,
		});
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toContain("/repos/theholocron/test-repo/pulls");
		expect(calls[0]?.body).toEqual({
			title: "feat: x",
			head: "feat/1-x",
			base: "alpha",
			body: "Refs #1",
			draft: true,
		});
		expect(result.node_id).toBe("PR_1");
	});
});

describe("pulls.updatePullRequest", () => {
	it("PATCHes only the fields given", async () => {
		const { fetch, calls } = stubFetch([{ body: RAW_PR }]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		await client.pulls.updatePullRequest(REPO, 42, { title: "fix: new" });
		expect(calls[0]?.method).toBe("PATCH");
		expect(calls[0]?.url).toContain("/repos/theholocron/test-repo/pulls/42");
		expect(calls[0]?.body).toEqual({ title: "fix: new" });
	});
});

describe("pulls.listOpenByHead", () => {
	it("GETs open pull requests by owner:branch", async () => {
		const { fetch, calls } = stubFetch([{ body: [RAW_PR] }]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		const result = await client.pulls.listOpenByHead(REPO, "feat/1-x");
		expect(calls[0]?.url).toContain("state=open&head=theholocron%3Afeat%2F1-x");
		expect(result).toHaveLength(1);
	});
});

describe("pulls.markReadyForReview", () => {
	it("sends the markPullRequestReadyForReview mutation with the node id", async () => {
		const { fetch, calls } = stubFetch([
			{ body: { data: { markPullRequestReadyForReview: { pullRequest: { id: "PR_1", isDraft: false } } } } },
		]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		await client.pulls.markReadyForReview("PR_1");
		expect(calls[0]?.url).toContain("/graphql");
		const body = calls[0]?.body as { query: string; variables: { pullRequestId: string } };
		expect(body.query).toContain("markPullRequestReadyForReview");
		expect(body.variables).toEqual({ pullRequestId: "PR_1" });
	});
});

describe("pulls.mergePullRequest", () => {
	it("puts the merge method and title on the pull request's merge endpoint", async () => {
		const { fetch, calls } = stubFetch([
			{ body: { sha: "m1", merged: true, message: "Pull Request successfully merged" } },
		]);
		const client = createGitHubClient({ token: TOKEN, fetch });
		const done = await client.pulls.mergePullRequest(REPO, 7, {
			merge_method: "squash",
			commit_title: "chore: sync",
		});
		expect(calls[0]?.method).toBe("PUT");
		expect(calls[0]?.url).toContain(`/repos/${REPO}/pulls/7/merge`);
		expect(calls[0]?.body).toEqual({ merge_method: "squash", commit_title: "chore: sync" });
		expect(done).toMatchObject({ merged: true, sha: "m1" });
	});
});
