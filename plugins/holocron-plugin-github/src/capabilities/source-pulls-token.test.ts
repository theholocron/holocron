import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createGitHubClient } from "../rest.js";
import { GitHubSource } from "./source.js";

const REPO = "theholocron/holocron";

const RAW_PR = {
	number: 7,
	node_id: "PR_node",
	title: "t",
	state: "open" as const,
	merged_at: null,
	draft: true,
	html_url: "https://github.com/theholocron/holocron/pull/7",
	head: { ref: "h", sha: "abc" },
};

const BOARD = {
	body: { data: { organization: { projectsV2: { nodes: [{ id: "P1", title: "Roadmap", closed: false }] } } } },
};

const client = (token: string, fetch: typeof globalThis.fetch) => createGitHubClient({ token, fetch });
const source = (
	admin: typeof globalThis.fetch,
	extra: ConstructorParameters<typeof GitHubSource>[1] extends infer O ? Partial<O> : never
) => new GitHubSource(client("admin", admin), { repo: REPO, repoRoot: process.cwd(), ...extra });

describe("GitHubSource and the pull requests token", () => {
	it("sends every pull request method through the pull requests client, and none through the repository client", async () => {
		const admin = stubFetch([]);
		const pulls = stubFetch(Array.from({ length: 12 }, () => ({ status: 200, body: [] as unknown })));
		const s = source(admin.fetch, { pullsClient: client("pulls", pulls.fetch) });
		await s.getPullRequest(1).catch(() => undefined);
		await s.listPullRequests("open");
		await s.listPullRequestCommits(1);
		await s.listPullRequestFiles(1);
		await s.createPullRequest({ title: "t", head: "h", base: "alpha" }).catch(() => undefined);
		await s.updatePullRequest(1, { title: "t" }).catch(() => undefined);
		await s.markReady(1).catch(() => undefined);
		await s.getPullRequestChecks(1).catch(() => undefined);
		expect(pulls.calls.length).toBeGreaterThanOrEqual(8);
		expect(admin.calls).toHaveLength(0);
	});

	it("uses the repository client for pull requests when there is no pull requests client", async () => {
		const admin = stubFetch([{ body: [] }]);
		await source(admin.fetch, {}).listPullRequests("open");
		expect(admin.calls).toHaveLength(1);
	});

	it("puts a pull request on boards with the organization client", async () => {
		const pulls = stubFetch([{ body: [] }, { status: 201, body: RAW_PR }]);
		const org = stubFetch([BOARD, { body: { data: {} } }]);
		const s = source(stubFetch([]).fetch, {
			pullsClient: client("pulls", pulls.fetch),
			orgClient: client("org", org.fetch),
		});
		await s.createPullRequest({ title: "t", head: "h", base: "alpha", projects: ["Roadmap"] });
		expect(org.calls).toHaveLength(2);
		expect(pulls.calls.map((c) => c.method)).toEqual(["GET", "POST"]);
	});

	it("falls back to the pull requests client for boards when there is no organization client, on create and on update", async () => {
		const pulls = stubFetch([
			{ body: [] },
			{ status: 201, body: RAW_PR },
			BOARD,
			{ body: { data: {} } },
			{ body: RAW_PR },
			BOARD,
			{ body: { data: {} } },
		]);
		const s = source(stubFetch([]).fetch, { pullsClient: client("pulls", pulls.fetch) });
		await s.createPullRequest({ title: "t", head: "h", base: "alpha", projects: ["Roadmap"] });
		await s.updatePullRequest(7, { projects: ["Roadmap"] });
		expect(pulls.calls.filter((c) => c.url.endsWith("/graphql"))).toHaveLength(4);
	});
});
