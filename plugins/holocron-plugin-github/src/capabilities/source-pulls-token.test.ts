import { ProviderApiError } from "@theholocron/cli";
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

	describe("a 403 on a pull request write (#3082)", () => {
		const DENIED = { status: 403, body: { message: "Resource not accessible by personal access token" } };

		it("says the admin token answered when there is no pull requests token, and keeps the status and the body", async () => {
			const admin = stubFetch([{ body: [] }, DENIED]);
			const err = await source(admin.fetch, {})
				.createPullRequest({ title: "t", head: "h", base: "alpha" })
				.catch((e: unknown) => e);
			expect(err).toBeInstanceOf(ProviderApiError);
			expect((err as ProviderApiError).message).toMatch(/HOLOCRON_PULLS_TOKEN is not set/);
			expect((err as ProviderApiError).message).toMatch(/HOLOCRON_ADMIN_TOKEN/);
			expect((err as ProviderApiError).message).toMatch(/→ 403/);
			expect((err as ProviderApiError).status).toBe(403);
			expect(String((err as ProviderApiError).details)).toMatch(/Resource not accessible/);
		});

		it("says the pull requests token lacks the permission when it was the one used", async () => {
			const pulls = stubFetch([DENIED]);
			const err = await source(stubFetch([]).fetch, { pullsClient: client("pulls", pulls.fetch) })
				.updatePullRequest(7, { title: "t" })
				.catch((e: unknown) => e);
			expect((err as ProviderApiError).message).toMatch(/HOLOCRON_PULLS_TOKEN does not carry Pull requests/);
			expect((err as ProviderApiError).message).not.toMatch(/ADMIN/);
		});

		it("explains markReady and mergePullRequest the same way", async () => {
			const markReady = await source(stubFetch([DENIED]).fetch, {})
				.markReady(7)
				.catch((e: unknown) => e);
			expect((markReady as ProviderApiError).message).toMatch(/HOLOCRON_ADMIN_TOKEN/);
			const merge = await source(stubFetch([DENIED]).fetch, {})
				.mergePullRequest(7)
				.catch((e: unknown) => e);
			expect((merge as ProviderApiError).message).toMatch(/HOLOCRON_ADMIN_TOKEN/);
		});

		it("leaves any other failure as it was", async () => {
			const admin = stubFetch([{ body: [] }, { status: 500, body: { message: "boom" } }]);
			const err = await source(admin.fetch, {})
				.createPullRequest({ title: "t", head: "h", base: "alpha" })
				.catch((e: unknown) => e);
			expect((err as ProviderApiError).status).toBe(500);
			expect((err as ProviderApiError).message).not.toMatch(/HOLOCRON_PULLS_TOKEN/);
		});
	});
});
