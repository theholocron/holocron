import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { MissingTokenError, ProviderApiError } from "@theholocron/cli";
import { stubFetch } from "@theholocron/http-client/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createGitHubClient } from "../rest.js";
import { GitHubSource } from "./source.js";

const REPO = "theholocron/holocron";

function makeSource(responses: Parameters<typeof stubFetch>[0], repoRoot: string = process.cwd()) {
	const { fetch, calls } = stubFetch(responses);
	const rest = createGitHubClient({ token: "pat", fetch });
	const source = new GitHubSource(rest, { repo: REPO, repoRoot });
	return { source, calls };
}

const RAW_PR = {
	number: 42,
	title: "fix: something",
	state: "closed" as const,
	merged_at: "2026-08-28T00:00:00Z",
	html_url: "https://github.com/theholocron/holocron/pull/42",
	head: { ref: "fix/something", sha: "abc1234" },
};

describe("GitHubSource.getPullRequest", () => {
	it("GETs /repos/{owner}/{name}/pulls/{number} and maps the result", async () => {
		const { source, calls } = makeSource([{ status: 200, body: RAW_PR }]);
		const pr = await source.getPullRequest(42);
		expect(calls[0]?.url).toContain("/repos/theholocron/holocron/pulls/42");
		expect(pr.number).toBe(42);
		expect(pr.title).toBe("fix: something");
		expect(pr.state).toBe("closed");
		expect(pr.merged).toBe(true);
		expect(pr.branch).toBe("fix/something");
		expect(pr.url).toBe("https://github.com/theholocron/holocron/pull/42");
	});

	it("sets merged: false when merged_at is null", async () => {
		const { source } = makeSource([{ status: 200, body: { ...RAW_PR, merged_at: null } }]);
		const pr = await source.getPullRequest(42);
		expect(pr.merged).toBe(false);
	});

	it("accepts a repo override", async () => {
		const { source, calls } = makeSource([{ status: 200, body: RAW_PR }]);
		await source.getPullRequest(42, "theholocron/clients");
		expect(calls[0]?.url).toContain("/repos/theholocron/clients/pulls/42");
	});
});

describe("GitHubSource.listPullRequests", () => {
	it("lists one state and maps each pull request, with its head sha", async () => {
		const { source, calls } = makeSource([
			{ status: 200, body: [RAW_PR, { ...RAW_PR, number: 43, merged_at: null }] },
		]);
		const prs = await source.listPullRequests("closed");
		expect(calls[0]?.url).toContain("/repos/theholocron/holocron/pulls?state=closed");
		expect(prs.map((p) => [p.number, p.merged, p.headSha])).toEqual([
			[42, true, "abc1234"],
			[43, false, "abc1234"],
		]);
	});

	it("accepts a repo override", async () => {
		const { source, calls } = makeSource([{ status: 200, body: [] }]);
		await source.listPullRequests("open", "theholocron/clients");
		expect(calls[0]?.url).toContain("/repos/theholocron/clients/pulls?state=open");
	});
});

describe("GitHubSource.listPullRequestCommits", () => {
	it("returns the commit shas of a pull request", async () => {
		const { source, calls } = makeSource([{ status: 200, body: [{ sha: "aaa" }, { sha: "bbb" }] }]);
		expect(await source.listPullRequestCommits(42)).toEqual(["aaa", "bbb"]);
		expect(calls[0]?.url).toContain("/repos/theholocron/holocron/pulls/42/commits");
	});

	it("accepts a repo override", async () => {
		const { source, calls } = makeSource([{ status: 200, body: [] }]);
		await source.listPullRequestCommits(7, "theholocron/clients");
		expect(calls[0]?.url).toContain("/repos/theholocron/clients/pulls/7/commits");
	});
});

describe("GitHubSource.listPullRequestFiles", () => {
	it("returns each changed path once, with the old path of a rename", async () => {
		const { source, calls } = makeSource([
			{
				status: 200,
				body: [
					{ filename: "cli/a.ts", status: "modified" },
					{ filename: "docs/new.md", previous_filename: "docs/old.md", status: "renamed" },
					{ filename: "cli/a.ts", status: "modified" },
				],
			},
		]);
		expect(await source.listPullRequestFiles(42)).toEqual(["cli/a.ts", "docs/new.md", "docs/old.md"]);
		expect(calls[0]?.url).toContain("/repos/theholocron/holocron/pulls/42/files");
	});

	it("accepts a repo override", async () => {
		const { source, calls } = makeSource([{ status: 200, body: [] }]);
		expect(await source.listPullRequestFiles(7, "theholocron/clients")).toEqual([]);
		expect(calls[0]?.url).toContain("/repos/theholocron/clients/pulls/7/files");
	});
});

describe("GitHubSource.readPullRequestState", () => {
	it("reads a pull request and says which repository it was asked of", async () => {
		const { source, calls } = makeSource([
			{
				status: 200,
				body: {
					number: 5,
					title: "t",
					state: "closed",
					merged_at: null,
					html_url: "u",
					head: { ref: "x", sha: "abc" },
					closed_at: "2026-11-01T00:00:00Z",
				},
			},
		]);
		expect(await source.readPullRequestState(5, "theholocron/clients")).toMatchObject({
			repo: "theholocron/clients",
			closed: true,
			closedAt: "2026-11-01T00:00:00Z",
		});
		expect(calls[0]?.url).toContain("/repos/theholocron/clients/pulls/5");
	});

	it("reads the source's own repository when none is named", async () => {
		const { source, calls } = makeSource([
			{
				status: 200,
				body: {
					number: 6,
					title: "t",
					state: "closed",
					merged_at: null,
					html_url: "u",
					head: { ref: "x", sha: "abc" },
					closed_at: "2026-11-02T00:00:00Z",
				},
			},
		]);
		expect(await source.readPullRequestState(6)).toMatchObject({ repo: REPO, closed: true });
		expect(calls[0]?.url).toContain(`/repos/${REPO}/pulls/6`);
	});
});

describe("GitHubSource.getPullRequestChecks", () => {
	const run = (id: number, name: string, status: string, conclusion: string | null, started: string) => ({
		id,
		name,
		status,
		conclusion,
		started_at: started,
		html_url: `https://x/runs/${id}`,
	});
	const prBody = {
		number: 5,
		head: { ref: "feat/5-x", sha: "abc" },
		state: "open",
		merged_at: null,
		title: "t",
		html_url: "u",
	};

	it("reads the head commit's runs and takes the newest aggregate", async () => {
		const { source, calls } = makeSource([
			{ status: 200, body: prBody },
			{
				status: 200,
				body: {
					check_runs: [
						run(1, "ci / Required checks", "completed", "failure", "2026-01-01T00:00:00Z"),
						run(2, "ci / Required checks", "completed", "success", "2026-01-01T01:00:00Z"),
						run(3, "test:unit / Conclusion", "completed", "failure", "2026-01-01T00:30:00Z"),
						run(4, "typecheck / Conclusion", "completed", "success", "2026-01-01T00:30:00Z"),
					],
				},
			},
		]);
		expect(await source.getPullRequestChecks(5)).toEqual({
			state: "success",
			sha: "abc",
			failing: [{ name: "test:unit / Conclusion", url: "https://x/runs/3" }],
		});
		expect(calls[1]?.url).toContain("/commits/abc/check-runs");
	});

	it("is failure, pending (running or cancelled) or none", async () => {
		const states = async (runs: ReturnType<typeof run>[]) => {
			const { source } = makeSource([
				{ status: 200, body: prBody },
				{ status: 200, body: { check_runs: runs } },
			]);
			return (await source.getPullRequestChecks(5)).state;
		};
		expect(await states([run(1, "ci / Required checks", "completed", "failure", "a")])).toBe("failure");
		expect(await states([run(1, "ci / Required checks", "in_progress", null, "a")])).toBe("pending");
		expect(await states([run(1, "ci / Required checks", "completed", "cancelled", "a")])).toBe("pending");
		expect(await states([run(1, "ci / Required checks", "completed", "neutral", "a")])).toBe("none");
		expect(await states([run(1, "other", "completed", "success", "a")])).toBe("none");
	});

	it("breaks a tie between runs with no start time by the newer id", async () => {
		const bare = (id: number, conclusion: string) => ({
			id,
			name: "ci / Required checks",
			status: "completed",
			conclusion,
			html_url: `https://x/runs/${id}`,
		});
		const { source } = makeSource([
			{ status: 200, body: prBody },
			{ status: 200, body: { check_runs: [bare(1, "failure"), bare(2, "success")] } },
		]);
		expect((await source.getPullRequestChecks(5)).state).toBe("success");
	});

	it("accepts a repo override", async () => {
		const { source, calls } = makeSource([
			{ status: 200, body: prBody },
			{ status: 200, body: { check_runs: [] } },
		]);
		await source.getPullRequestChecks(5, "theholocron/clients");
		expect(calls[0]?.url).toContain("/repos/theholocron/clients/pulls/5");
	});

	it("with no required checks it makes exactly the same two calls as before and never reads statuses", async () => {
		const { source, calls } = makeSource([
			{ status: 200, body: prBody },
			{ status: 200, body: { check_runs: [] } },
		]);
		await source.getPullRequestChecks(5);
		expect(calls.map((c) => c.url)).toEqual([
			expect.stringContaining("/repos/theholocron/holocron/pulls/5"),
			expect.stringContaining("/commits/abc/check-runs"),
		]);
	});

	describe("with the required checks (a repo with no aggregate)", () => {
		const required = { expected: ["test:unit", "lint:code"], statuses: [] };

		it("is success when every required check is green, and lists an optional failure without blocking", async () => {
			const { source, calls } = makeSource([
				{ status: 200, body: prBody },
				{
					status: 200,
					body: {
						check_runs: [
							run(1, "test:unit / Conclusion", "completed", "success", "2026-01-01T00:00:00Z"),
							run(2, "lint:code / Conclusion", "completed", "success", "2026-01-01T00:00:00Z"),
							run(3, "scan:secrets / Conclusion", "completed", "failure", "2026-01-01T00:00:00Z"),
						],
					},
				},
			]);
			expect(await source.getPullRequestChecks(5, undefined, required)).toEqual({
				state: "success",
				sha: "abc",
				failing: [{ name: "scan:secrets / Conclusion", url: "https://x/runs/3", required: false }],
			});
			// A pull request and its runs; no statuses were required, so none were read.
			expect(calls).toHaveLength(2);
			expect(calls[1]?.url).toContain("/commits/abc/check-runs");
		});

		it("is failure with the required failure listed first, and pending while one has not posted", async () => {
			const failed = makeSource([
				{ status: 200, body: prBody },
				{
					status: 200,
					body: {
						check_runs: [
							run(1, "test:unit / Conclusion", "completed", "failure", "a"),
							run(2, "lint:code / Conclusion", "in_progress", null, "a"),
						],
					},
				},
			]);
			expect(await failed.source.getPullRequestChecks(5, undefined, required)).toMatchObject({
				state: "failure",
				failing: [{ name: "test:unit", required: true }],
			});
			const waiting = makeSource([
				{ status: 200, body: prBody },
				{ status: 200, body: { check_runs: [run(1, "test:unit / Conclusion", "completed", "success", "a")] } },
			]);
			expect((await waiting.source.getPullRequestChecks(5, undefined, required)).state).toBe("pending");
		});

		it("names the required checks not yet green, and leaves the aggregate's answer without the field", async () => {
			const waiting = makeSource([
				{ status: 200, body: prBody },
				{
					status: 200,
					body: { check_runs: [run(1, "test:unit / Conclusion", "completed", "cancelled", "a")] },
				},
			]);
			expect(await waiting.source.getPullRequestChecks(5, undefined, required)).toEqual({
				state: "pending",
				sha: "abc",
				failing: [],
				pending: ["test:unit", "lint:code"],
			});
			const aggregate = makeSource([
				{ status: 200, body: prBody },
				{ status: 200, body: { check_runs: [run(1, "ci / Required checks", "in_progress", null, "a")] } },
			]);
			expect(await aggregate.source.getPullRequestChecks(5)).not.toHaveProperty("pending");
		});

		it("reads the commit's statuses when a status context is required, and a repo override applies", async () => {
			const { source, calls } = makeSource([
				{ status: 200, body: prBody },
				{ status: 200, body: { check_runs: [run(1, "test:unit / Conclusion", "completed", "success", "a")] } },
				{
					status: 200,
					body: [{ id: 1, context: "codecov/patch", state: "failure", target_url: null, created_at: "t" }],
				},
			]);
			const result = await source.getPullRequestChecks(5, "theholocron/clients", {
				expected: ["test:unit"],
				statuses: ["codecov/patch"],
			});
			expect(result.state).toBe("failure");
			expect(result.failing).toEqual([{ name: "codecov/patch", required: true }]);
			expect(calls[2]?.url).toContain("/repos/theholocron/clients/commits/abc/statuses");
		});

		it("is none, never success, when the list is empty", async () => {
			const { source } = makeSource([
				{ status: 200, body: prBody },
				{ status: 200, body: { check_runs: [] } },
			]);
			expect((await source.getPullRequestChecks(5, undefined, { expected: [], statuses: [] })).state).toBe(
				"none"
			);
		});
	});
});

describe("GitHubSource.listBranches", () => {
	it("maps each branch to its name and sha", async () => {
		const { source, calls } = makeSource([{ status: 200, body: [{ name: "alpha", commit: { sha: "abc" } }] }]);
		expect(await source.listBranches()).toEqual([{ name: "alpha", sha: "abc" }]);
		expect(calls[0]?.url).toContain("/repos/theholocron/holocron/branches?per_page=100");
	});

	it("accepts a repo override", async () => {
		const { source, calls } = makeSource([{ status: 200, body: [] }]);
		await source.listBranches("theholocron/clients");
		expect(calls[0]?.url).toContain("/repos/theholocron/clients/branches");
	});
});

describe("GitHubSource.deleteBranch", () => {
	it("DELETEs the branch's ref", async () => {
		const { source, calls } = makeSource([{ status: 204 }]);
		await source.deleteBranch("feat/x");
		expect(calls[0]?.method).toBe("DELETE");
		expect(calls[0]?.url).toContain("/repos/theholocron/holocron/git/refs/heads/feat/x");
	});

	it("accepts a repo override", async () => {
		const { source, calls } = makeSource([{ status: 204 }]);
		await source.deleteBranch("x", "theholocron/clients");
		expect(calls[0]?.url).toContain("/repos/theholocron/clients/git/refs/heads/x");
	});

	it("treats a branch that is already gone as deleted", async () => {
		const { source } = makeSource([{ status: 422, body: { message: "Reference does not exist" } }]);
		await expect(source.deleteBranch("gone")).resolves.toBeUndefined();
	});

	it("rethrows any other 422", async () => {
		const { source } = makeSource([{ status: 422, body: { message: "Something else" } }]);
		await expect(source.deleteBranch("x")).rejects.toBeInstanceOf(ProviderApiError);
	});

	it("rethrows a failure that is not an API error", async () => {
		const { source } = makeSource([{ status: 500, body: {} }]);
		await expect(source.deleteBranch("x")).rejects.toThrow();
	});
});

describe("GitHubSource — REST methods", () => {
	it("whoami → GET /user", async () => {
		const { source, calls } = makeSource([{ status: 200, body: { login: "iamnewton" } }]);
		expect(await source.whoami()).toEqual({ login: "iamnewton" });
		expect(calls[0]?.url).toBe("https://api.github.com/user");
	});

	it("getRepo returns owner + name + default_branch", async () => {
		const { source, calls } = makeSource([{ status: 200, body: { default_branch: "trunk" } }]);
		const result = await source.getRepo();
		expect(result).toEqual({ owner: "theholocron", name: "holocron", defaultBranch: "trunk" });
		expect(calls[0]?.url).toBe(`https://api.github.com/repos/${REPO}`);
	});

	it("throws ProviderApiError on auth failure", async () => {
		const { source } = makeSource([{ status: 401, text: "bad creds" }]);
		await expect(source.whoami()).rejects.toBeInstanceOf(ProviderApiError);
	});

	it("listRulesets → GET /repos/{repo}/rulesets", async () => {
		const body = [{ id: 1, name: "main", enforcement: "active" }];
		const { source, calls } = makeSource([{ status: 200, body }]);
		expect(await source.listRulesets()).toEqual(body);
		expect(calls[0]?.url).toBe(`https://api.github.com/repos/${REPO}/rulesets`);
	});

	it("createRuleset → POST with payload", async () => {
		const { source, calls } = makeSource([{ status: 201, body: { id: 99, name: "main", enforcement: "active" } }]);
		await source.createRuleset({ name: "main", target: "branch" });
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.body).toEqual({ name: "main", target: "branch" });
	});

	it("updateRuleset → PUT to ruleset id", async () => {
		const { source, calls } = makeSource([{ status: 200, body: { id: 99, name: "main", enforcement: "active" } }]);
		await source.updateRuleset(99, { name: "main" });
		expect(calls[0]?.method).toBe("PUT");
		expect(calls[0]?.url).toBe(`https://api.github.com/repos/${REPO}/rulesets/99`);
	});

	it("updateRepoSettings → PATCH /repos/{repo}", async () => {
		const { source, calls } = makeSource([{ status: 200, body: {} }]);
		await source.updateRepoSettings({ allow_squash_merge: true });
		expect(calls[0]?.method).toBe("PATCH");
		expect(calls[0]?.url).toBe(`https://api.github.com/repos/${REPO}`);
		expect(calls[0]?.body).toEqual({ allow_squash_merge: true });
	});

	it("syncTeams → PUT /orgs/{org}/teams/{slug}/repos/{owner}/{repo}", async () => {
		const { source, calls } = makeSource([{ status: 204 }]);
		const result = await source.syncTeams(["gatekeepers"]);
		expect(calls[0]?.method).toBe("PUT");
		expect(calls[0]?.url).toBe(
			`https://api.github.com/orgs/theholocron/teams/gatekeepers/repos/theholocron/holocron`
		);
		expect(calls[0]?.body).toEqual({ permission: "push" });
		expect(result).toBe("1 team synced");
	});

	it("syncDescription → PATCH /repos/{repo} with description", async () => {
		const { source, calls } = makeSource([{ status: 200, body: {} }]);
		const result = await source.syncDescription("A great tool.");
		expect(calls[0]?.method).toBe("PATCH");
		expect(calls[0]?.url).toBe(`https://api.github.com/repos/${REPO}`);
		expect(calls[0]?.body).toEqual({ description: "A great tool." });
		expect(result).toBe("description updated");
	});

	it("syncHomepage → PATCH /repos/{repo} with homepage", async () => {
		const { source, calls } = makeSource([{ status: 200, body: {} }]);
		const result = await source.syncHomepage("https://example.com");
		expect(calls[0]?.method).toBe("PATCH");
		expect(calls[0]?.url).toBe(`https://api.github.com/repos/${REPO}`);
		expect(calls[0]?.body).toEqual({ homepage: "https://example.com" });
		expect(result).toBe("homepage updated");
	});

	it("enableVulnerabilityAlerts → PUT /vulnerability-alerts", async () => {
		const { source, calls } = makeSource([{ status: 204 }]);
		await source.enableVulnerabilityAlerts();
		expect(calls[0]?.method).toBe("PUT");
		expect(calls[0]?.url).toBe(`https://api.github.com/repos/${REPO}/vulnerability-alerts`);
	});

	it("enableAutomatedSecurityFixes → PUT /automated-security-fixes", async () => {
		const { source, calls } = makeSource([{ status: 204 }]);
		await source.enableAutomatedSecurityFixes();
		expect(calls[0]?.url).toBe(`https://api.github.com/repos/${REPO}/automated-security-fixes`);
	});

	it("enableSecretScanning → PATCH /repos/{repo} with security_and_analysis", async () => {
		const { source, calls } = makeSource([{ status: 200, body: {} }]);
		await source.enableSecretScanning();
		expect(calls[0]?.method).toBe("PATCH");
		expect(calls[0]?.body).toEqual({
			security_and_analysis: {
				secret_scanning: { status: "enabled" },
				secret_scanning_push_protection: { status: "enabled" },
				secret_scanning_validity_checks: { status: "enabled" },
				secret_scanning_non_provider_patterns: { status: "enabled" },
			},
		});
	});

	it("enablePrivateVulnerabilityReporting → PUT", async () => {
		const { source, calls } = makeSource([{ status: 204 }]);
		await source.enablePrivateVulnerabilityReporting();
		expect(calls[0]?.url).toBe(`https://api.github.com/repos/${REPO}/private-vulnerability-reporting`);
	});

	it("protectBranch → PUT /branches/{branch}/protection", async () => {
		const { source, calls } = makeSource([{ status: 200, body: {} }]);
		await source.protectBranch("main", { required_status_checks: null });
		expect(calls[0]?.method).toBe("PUT");
		expect(calls[0]?.url).toBe(`https://api.github.com/repos/${REPO}/branches/main/protection`);
		expect(calls[0]?.body).toEqual({ required_status_checks: null });
	});

	it("enableCodeScanning → returns run ID string", async () => {
		const { source } = makeSource([{ status: 201, body: { run_id: 42 } }]);
		expect(await source.enableCodeScanning()).toBe("run 42");
	});

	it("disableDefaultCodeScanning → calls the disable endpoint", async () => {
		const { source, calls } = makeSource([{ status: 204 }]);
		await source.disableDefaultCodeScanning();
		expect(calls[0]?.url).toMatch(/repos\/.*\/code-scanning\/default-setup/);
	});

	it("enableDependencyGraph calls the GitHub API without throwing", async () => {
		const { source, calls } = makeSource([{ status: 200, body: {} }]);
		await source.enableDependencyGraph();
		expect(calls).toHaveLength(1);
	});

	it("syncProperties → PATCH /repos/{repo}/properties/values", async () => {
		const { source, calls } = makeSource([{ status: 204 }]);
		const result = await source.syncProperties({ team: "infra", env: "prod" });
		expect(calls[0]?.method).toBe("PATCH");
		expect(calls[0]?.url).toBe(`https://api.github.com/repos/${REPO}/properties/values`);
		expect(typeof result).toBe("string");
	});

	it("orgHasPropertyDefinitions → GET /orgs/{org}/properties/schema", async () => {
		const { source, calls } = makeSource([{ status: 200, body: [] }]);
		expect(await source.orgHasPropertyDefinitions()).toBe(false);
		expect(calls[0]?.url).toContain("/properties/schema");
	});

	it("checkPropertyValues → compares with the organization's definitions, read with the org client when there is one", async () => {
		const SCHEMA = [{ property_name: "holocron_capabilities", value_type: "multi_select", allowed_values: ["ci"] }];
		const { fetch, calls } = stubFetch([{ status: 200, body: SCHEMA }]);
		const withOrg = new GitHubSource(createGitHubClient({ token: "pat", fetch: stubFetch([]).fetch }), {
			repo: REPO,
			repoRoot: process.cwd(),
			orgClient: createGitHubClient({ token: "org-pat", fetch }),
		});
		expect(await withOrg.checkPropertyValues({ holocron_capabilities: ["ci", "credentials"] })).toEqual([
			'holocron_capabilities has "credentials", which is not one of its allowed values (ci)',
		]);
		expect(calls[0]?.url).toContain("/properties/schema");

		const { source } = makeSource([{ status: 200, body: SCHEMA }]);
		expect(await source.checkPropertyValues({ holocron_capabilities: ["ci"] })).toEqual([]);
	});

	it("getOrgPropertyValues and addOrgPropertyValues → read and extend the organization's property, with the org client when there is one", async () => {
		const CAPS = { property_name: "holocron_capabilities", value_type: "multi_select", allowed_values: ["ci"] };
		const org = stubFetch([{ body: [CAPS] }, { body: [CAPS] }, { body: CAPS }]);
		const withOrg = new GitHubSource(createGitHubClient({ token: "pat", fetch: stubFetch([]).fetch }), {
			repo: REPO,
			repoRoot: process.cwd(),
			orgClient: createGitHubClient({ token: "org-pat", fetch: org.fetch }),
		});
		expect(await withOrg.getOrgPropertyValues("holocron_capabilities")).toEqual(["ci"]);
		expect(await withOrg.addOrgPropertyValues("holocron_capabilities", ["ci", "projects"])).toEqual(["projects"]);
		expect(org.calls.map((c) => c.method)).toEqual(["GET", "GET", "PUT"]);

		const { source } = makeSource([{ body: [CAPS] }, { body: [CAPS] }]);
		expect(await source.getOrgPropertyValues("holocron_capabilities")).toEqual(["ci"]);
		expect(await source.addOrgPropertyValues("holocron_capabilities", ["ci"])).toEqual([]);
	});

	it("syncProperties → asks the org client for the definitions when GitHub refuses a value", async () => {
		const orgSide = stubFetch([{ status: 200, body: [] }]);
		const repoSide = stubFetch([{ status: 422, text: JSON.stringify({ message: "Validation Failed" }) }]);
		const withOrg = new GitHubSource(createGitHubClient({ token: "pat", fetch: repoSide.fetch }), {
			repo: REPO,
			repoRoot: process.cwd(),
			orgClient: createGitHubClient({ token: "org-pat", fetch: orgSide.fetch }),
		});
		await expect(withOrg.syncProperties({ lifecycle: "active" })).rejects.toThrow(
			/GitHub refused the custom properties/
		);
		expect(orgSide.calls[0]?.url).toContain("/properties/schema");
	});

	it("syncTopics → PUT /repos/{repo}/topics", async () => {
		const { source, calls } = makeSource([{ status: 200, body: { names: ["cli", "tool"] } }]);
		const result = await source.syncTopics(["cli", "tool"]);
		expect(calls[0]?.method).toBe("PUT");
		expect(calls[0]?.url).toBe(`https://api.github.com/repos/${REPO}/topics`);
		expect(calls[0]?.body).toEqual({ names: ["cli", "tool"] });
		expect(typeof result).toBe("string");
	});

	it("syncVariables → reconciles the repository's variables", async () => {
		const { source, calls } = makeSource([
			{ status: 200, body: { total_count: 0, variables: [] } },
			{ status: 201 },
		]);
		expect(await source.syncVariables({ TURBO_TEAM: "iamnewton" })).toBe("1 created, 0 updated, 0 unchanged");
		expect(calls[1]?.url).toBe(`https://api.github.com/repos/${REPO}/actions/variables`);
	});

	it("syncOrgVariables → uses the org client, and says so when there is none", async () => {
		const { fetch, calls } = stubFetch([{ status: 200, body: { total_count: 0, variables: [] } }, { status: 201 }]);
		const orgClient = createGitHubClient({ token: "org-pat", fetch });
		const withOrg = new GitHubSource(createGitHubClient({ token: "pat", fetch: stubFetch([]).fetch }), {
			repo: REPO,
			repoRoot: process.cwd(),
			orgClient,
		});
		await withOrg.syncOrgVariables("theholocron", { A: { value: "1", visibility: "all" } });
		expect(calls[1]?.url).toBe("https://api.github.com/orgs/theholocron/actions/variables");

		const { source } = makeSource([]);
		await expect(source.syncOrgVariables("theholocron", { A: { value: "1", visibility: "all" } })).rejects.toThrow(
			/HOLOCRON_ORG_TOKEN/
		);
	});

	it("listVariables → the repository's variables by name, with their values", async () => {
		const { source, calls } = makeSource([
			{
				status: 200,
				body: {
					total_count: 2,
					variables: [
						{ name: "A", value: "1" },
						{ name: "B", value: "2" },
					],
				},
			},
		]);
		expect(await source.listVariables()).toEqual({ A: "1", B: "2" });
		expect(calls[0]?.url).toContain(`/repos/${REPO}/actions/variables`);
	});

	it("listOrgVariables → the org's variables with their visibility, from the org client", async () => {
		const { fetch, calls } = stubFetch([
			{
				status: 200,
				body: {
					total_count: 2,
					variables: [
						{ name: "A", value: "1", visibility: "private" },
						{ name: "B", value: "2" },
					],
				},
			},
		]);
		const withOrg = new GitHubSource(createGitHubClient({ token: "pat", fetch: stubFetch([]).fetch }), {
			repo: REPO,
			repoRoot: process.cwd(),
			orgClient: createGitHubClient({ token: "org-pat", fetch }),
		});
		expect(await withOrg.listOrgVariables("theholocron")).toEqual({
			A: { value: "1", visibility: "private" },
			B: { value: "2", visibility: "all" },
		});
		expect(calls[0]?.url).toContain("/orgs/theholocron/actions/variables");
	});

	it("listOrgVariables → a MissingTokenError naming the org token when there is none", async () => {
		const { source } = makeSource([]);
		const err = await source.listOrgVariables("theholocron").catch((e: unknown) => e);
		expect(err).toBeInstanceOf(MissingTokenError);
		expect((err as Error).message).toMatch(/HOLOCRON_ORG_TOKEN/);
	});

	it("syncLabels → syncs canonical labels against the repo", async () => {
		// GET labels, then POST a new one
		const { source, calls } = makeSource([
			{ status: 200, body: [] },
			{ status: 201, body: { id: 1, name: "bug", color: "d73a4a", description: "" } },
		]);
		const result = await source.syncLabels([{ name: "bug", color: "d73a4a", description: "" }], []);
		expect(calls[0]?.url).toMatch(`https://api.github.com/repos/${REPO}/labels`);
		expect(typeof result).toBe("string");
	});
});

describe("GitHubSource — ensureLabels", () => {
	it("makes the labels the repo lacks", async () => {
		const { source, calls } = makeSource([
			{ status: 200, body: [] },
			{ status: 201, body: { id: 1, name: "area:cli", color: "c5def5", description: "" } },
		]);
		const result = await source.ensureLabels([{ name: "area:cli", color: "c5def5", description: "" }]);
		expect(result).toBe("1 created, 0 already there");
		expect(calls[1]?.method).toBe("POST");
	});
});

describe("GitHubSource — configurePages", () => {
	const PAGES_URL = `https://api.github.com/repos/${REPO}/pages`;

	// configurePages creates its own pagesClient using this.fetchImpl.
	// Pass the same stub fetch to SourceOptions so all calls are intercepted.
	function makeSourceForPages(responses: Parameters<typeof stubFetch>[0]) {
		const { fetch, calls } = stubFetch(responses);
		const rest = createGitHubClient({ token: "admin-pat", fetch });
		const source = new GitHubSource(rest, { repo: REPO, repoRoot: process.cwd(), fetch });
		return { source, calls };
	}

	it("POST then PUT when Pages is not yet enabled", async () => {
		const { source, calls } = makeSourceForPages([
			{ status: 404, body: { message: "Not Found" } },
			{
				status: 201,
				body: { build_type: "workflow", status: "building", https_enforced: false, custom_domain: null },
			},
			{ status: 204 },
		]);
		await source.configurePages!({ build: "workflow" }, "deploy-pat");
		expect(calls[0]?.url).toBe(PAGES_URL);
		expect(calls[0]?.method).toBe("GET");
		expect(calls[1]?.url).toBe(PAGES_URL);
		expect(calls[1]?.method).toBe("POST");
		expect(calls[1]?.body).toMatchObject({ build_type: "workflow" });
		expect(calls[2]?.url).toBe(PAGES_URL);
		expect(calls[2]?.method).toBe("PUT");
		expect(calls[2]?.body).toMatchObject({ build_type: "workflow" });
	});

	it("skips POST when Pages already exists", async () => {
		const { source, calls } = makeSourceForPages([
			{
				status: 200,
				body: { build_type: "workflow", status: "built", https_enforced: false, custom_domain: null },
			},
			{ status: 204 },
		]);
		await source.configurePages!({ build: "workflow" }, "deploy-pat");
		expect(calls).toHaveLength(2);
		expect(calls[0]?.method).toBe("GET");
		expect(calls[1]?.method).toBe("PUT");
	});

	it("includes cname and https_enforced in PUT when provided", async () => {
		const { source, calls } = makeSourceForPages([
			{
				status: 200,
				body: { build_type: "workflow", status: "built", https_enforced: false, custom_domain: null },
			},
			{ status: 204 },
		]);
		await source.configurePages!({ build: "workflow", domain: "docs.theholocron.dev", https: true }, "deploy-pat");
		expect(calls[1]?.body).toMatchObject({
			build_type: "workflow",
			cname: "docs.theholocron.dev",
			https_enforced: true,
		});
	});

	it("omits cname and https_enforced when not provided", async () => {
		const { source, calls } = makeSourceForPages([
			{
				status: 200,
				body: { build_type: "workflow", status: "built", https_enforced: false, custom_domain: null },
			},
			{ status: 204 },
		]);
		await source.configurePages!({ build: "workflow" }, "deploy-pat");
		expect(calls[1]?.body).not.toHaveProperty("cname");
		expect(calls[1]?.body).not.toHaveProperty("https_enforced");
	});

	it("uses legacy build type with gh-pages source for branch", async () => {
		const { source, calls } = makeSourceForPages([
			{ status: 404, body: { message: "Not Found" } },
			{
				status: 201,
				body: { build_type: "legacy", status: "building", https_enforced: false, custom_domain: null },
			},
			{ status: 204 },
		]);
		await source.configurePages!({ build: "branch" }, "deploy-pat");
		expect(calls[1]?.body).toMatchObject({
			build_type: "legacy",
			source: { branch: "gh-pages", path: "/" },
		});
		expect(calls[2]?.body).toMatchObject({
			build_type: "legacy",
			source: { branch: "gh-pages", path: "/" },
		});
	});

	it("uses the deploy token (not the admin token) for Pages API calls", async () => {
		const { source, calls } = makeSourceForPages([
			{
				status: 200,
				body: { build_type: "workflow", status: "built", https_enforced: false, custom_domain: null },
			},
			{ status: 204 },
		]);
		await source.configurePages!({ build: "workflow" }, "deploy-pat-xyz");
		expect(calls[0]?.headers["authorization"]).toBe("Bearer deploy-pat-xyz");
	});
});

describe("GitHubSource — workflow files (local fs)", () => {
	let repoRoot: string;

	beforeEach(async () => {
		repoRoot = await mkdtemp(join(tmpdir(), "holocron-source-"));
	});

	afterEach(async () => {
		await rm(repoRoot, { recursive: true, force: true });
	});

	it("listWorkflowFiles returns [] when .github/workflows is missing", async () => {
		const { source } = makeSource([], repoRoot);
		expect(await source.listWorkflowFiles()).toEqual([]);
	});

	it("listWorkflowFiles returns only .yml/.yaml files, sorted", async () => {
		const dir = join(repoRoot, ".github", "workflows");
		await mkdir(dir, { recursive: true });
		await writeFile(join(dir, "unit-tests.yml"), "name: unit");
		await writeFile(join(dir, "lint.yaml"), "name: lint");
		await writeFile(join(dir, "README.md"), "docs");

		const { source } = makeSource([], repoRoot);
		expect(await source.listWorkflowFiles()).toEqual(["lint.yaml", "unit-tests.yml"]);
	});

	it("readWorkflowFile returns the file contents", async () => {
		const dir = join(repoRoot, ".github", "workflows");
		await mkdir(dir, { recursive: true });
		await writeFile(join(dir, "unit.yml"), "name: unit tests");

		const { source } = makeSource([], repoRoot);
		expect(await source.readWorkflowFile("unit.yml")).toBe("name: unit tests");
	});

	it("readWorkflowFile returns null when the file does not exist", async () => {
		const { source } = makeSource([], repoRoot);
		expect(await source.readWorkflowFile("missing.yml")).toBeNull();
	});

	it("writeWorkflowFile creates .github/workflows if missing", async () => {
		const { source } = makeSource([], repoRoot);
		await source.writeWorkflowFile("lint.yml", "name: lint");
		const written = await readFile(join(repoRoot, ".github", "workflows", "lint.yml"), "utf8");
		expect(written).toBe("name: lint");
	});

	it("removeWorkflowFile deletes an existing file", async () => {
		const dir = join(repoRoot, ".github", "workflows");
		await mkdir(dir, { recursive: true });
		await writeFile(join(dir, "old.yml"), "name: old");

		const { source } = makeSource([], repoRoot);
		await source.removeWorkflowFile("old.yml");
		expect(await source.readWorkflowFile("old.yml")).toBeNull();
	});

	it("removeWorkflowFile is a noop when the file is missing", async () => {
		const { source } = makeSource([], repoRoot);
		await expect(source.removeWorkflowFile("phantom.yml")).resolves.toBeUndefined();
	});

	it("writeRepoFile creates nested directories and writes the file", async () => {
		const { source } = makeSource([], repoRoot);
		await source.writeRepoFile("docs/api/README.md", "# API");
		const written = await readFile(join(repoRoot, "docs/api/README.md"), "utf8");
		expect(written).toBe("# API");
	});

	it("writeWorkflowFile throws when .github/workflows path is occupied by a file", async () => {
		await mkdir(join(repoRoot, ".github"), { recursive: true });
		await writeFile(join(repoRoot, ".github", "workflows"), "I am a file");
		const { source } = makeSource([], repoRoot);
		await expect(source.writeWorkflowFile("lint.yml", "name: lint")).rejects.toThrow(
			/exists but is not a directory/
		);
	});

	it("listWorkflowFiles rethrows non-ENOENT errors", async () => {
		// Putting a file at the workflows path makes readdir throw ENOTDIR, not ENOENT.
		await mkdir(join(repoRoot, ".github"), { recursive: true });
		await writeFile(join(repoRoot, ".github", "workflows"), "not a directory");
		const { source } = makeSource([], repoRoot);
		await expect(source.listWorkflowFiles()).rejects.toThrow();
	});

	it("resolves workflow/repo files against the real git root, not a --cwd subpackage directory (holocron#1072)", async () => {
		// Simulates `holocron setup --cwd apps/sentinel` -- the
		// constructor's own opts.repoRoot is the subpackage directory, not
		// the repo root .github/ actually lives at.
		await mkdir(join(repoRoot, ".git"));
		const subpackage = join(repoRoot, "apps", "sentinel");
		await mkdir(subpackage, { recursive: true });

		const { source } = makeSource([], subpackage);

		await source.writeWorkflowFile("delivery.previewDeploy.yml", "name: preview deploy");
		const written = await readFile(join(repoRoot, ".github", "workflows", "delivery.previewDeploy.yml"), "utf8");
		expect(written).toBe("name: preview deploy");
		expect(await source.readWorkflowFile("delivery.previewDeploy.yml")).toBe("name: preview deploy");
		// Not written into the subpackage's own, GitHub-invisible .github/.
		expect(existsSync(join(subpackage, ".github"))).toBe(false);

		await source.writeRepoFile("docs/sentinel.md", "# Sentinel");
		expect(await readFile(join(repoRoot, "docs", "sentinel.md"), "utf8")).toBe("# Sentinel");
	});

	it("readWorkflowFile rethrows non-ENOENT errors", async () => {
		await mkdir(join(repoRoot, ".github"), { recursive: true });
		await writeFile(join(repoRoot, ".github", "workflows"), "not a directory");
		const { source } = makeSource([], repoRoot);
		await expect(source.readWorkflowFile("lint.yml")).rejects.toThrow();
	});

	it("removeWorkflowFile rethrows non-ENOENT errors", async () => {
		await mkdir(join(repoRoot, ".github"), { recursive: true });
		await writeFile(join(repoRoot, ".github", "workflows"), "not a directory");
		const { source } = makeSource([], repoRoot);
		await expect(source.removeWorkflowFile("lint.yml")).rejects.toThrow();
	});
});

describe("GitHubSource — team members and files", () => {
	it("teamMembers maps GitHub's members to string ids and logins", async () => {
		const { source, calls } = makeSource([{ body: [{ id: 5, login: "luke", type: "User" }] }]);
		expect(await source.teamMembers("gatekeepers")).toEqual([{ id: "5", login: "luke" }]);
		expect(calls[0]?.url).toContain("/orgs/theholocron/teams/gatekeepers/members");
	});

	it("readFile decodes the content and returns the sha as the version", async () => {
		const { source, calls } = makeSource([
			{
				body: {
					content: Buffer.from("hello ✓").toString("base64"),
					encoding: "base64",
					sha: "abc",
					name: "a",
					path: "a",
				},
			},
		]);
		expect(await source.readFile("notifications/x.json", "theholocron/.github-private")).toEqual({
			content: "hello ✓",
			version: "abc",
		});
		expect(calls[0]?.url).toContain("/repos/theholocron/.github-private/contents/notifications/x.json");
	});

	it("readFile reads this repo by default and returns null for a file that does not exist", async () => {
		const { source, calls } = makeSource([
			{ status: 404, body: { message: "Not Found" } },
			{ body: { full_name: "theholocron/holocron" } },
		]);
		expect(await source.readFile("x.json")).toBeNull();
		expect(calls[0]?.url).toContain("/repos/theholocron/holocron/contents/x.json");
	});

	it("readFile and writeFile use the user-sync client first, then the org client, then the repo client", async () => {
		const tokens: string[] = [];
		const client = (token: string) =>
			createGitHubClient({
				token,
				fetch: (async (_url: string, init?: RequestInit) => {
					tokens.push(new Headers(init?.headers).get("authorization") ?? "");
					return new Response(JSON.stringify({ message: "Not Found" }), { status: 404 });
				}) as unknown as typeof fetch,
			});
		const make = (over: { org?: boolean; sync?: boolean }) =>
			new GitHubSource(client("repo"), {
				repo: REPO,
				repoRoot: process.cwd(),
				...(over.org ? { orgClient: client("org") } : {}),
				...(over.sync ? { userSyncClient: client("sync") } : {}),
			});
		for (const [over, expected] of [
			[{ org: true, sync: true }, "sync"],
			[{ org: true }, "org"],
			[{}, "repo"],
		] as const) {
			tokens.length = 0;
			await make(over)
				.readFile("x.json", "theholocron/.github-private")
				.catch(() => undefined);
			await make(over)
				.writeFile("x.json", "{}", { message: "m", repo: "theholocron/.github-private" })
				.catch(() => undefined);
			expect(tokens.length).toBeGreaterThan(0);
			expect(new Set(tokens)).toEqual(new Set([expect.stringContaining(expected)]));
		}
	});

	it("readFile and writeFile say which token permission is missing on a 403", async () => {
		const read = makeSource([{ status: 403, body: {} }]);
		await expect(read.source.readFile("x.json", "theholocron/.github-private")).rejects.toThrow(
			/cannot read files in theholocron\/\.github-private.*Contents: read/
		);
		const write = makeSource([{ status: 403, body: {} }]);
		await expect(
			write.source.writeFile("x.json", "{}", { message: "m", repo: "theholocron/.github-private" })
		).rejects.toThrow(/cannot write files.*read and write/);
		const other = makeSource([{ status: 500, body: {} }]);
		await expect(other.source.writeFile("x.json", "{}", { message: "m" })).rejects.toMatchObject({ status: 500 });
	});

	it("readFile does not mistake a repo the token cannot see for a missing file", async () => {
		const hidden = makeSource([
			{ status: 404, body: {} },
			{ status: 404, body: {} },
		]);
		await expect(hidden.source.readFile("x.json", "theholocron/.github-private")).rejects.toThrow(
			/was not found: it does not exist, or the token cannot see it/
		);
		const broken = makeSource([
			{ status: 404, body: {} },
			{ status: 500, body: {} },
		]);
		await expect(broken.source.readFile("x.json")).rejects.toMatchObject({ status: 500 });
	});

	it("teamMembers asks the organisation it is given, not the repo's owner", async () => {
		const { source, calls } = makeSource([{ body: [] }]);
		await source.teamMembers("gatekeepers", "other-org");
		expect(calls[0]?.url).toContain("/orgs/other-org/teams/gatekeepers/members");
	});

	it("readFile passes any other failure through, and refuses an encoding it cannot decode", async () => {
		const failing = makeSource([{ status: 500, body: {} }]);
		await expect(failing.source.readFile("x.json")).rejects.toMatchObject({ status: 500 });
		const odd = makeSource([{ body: { content: "x", encoding: "none", sha: "s", name: "a", path: "a" } }]);
		await expect(odd.source.readFile("x.json")).rejects.toThrow(/unexpected encoding/);
	});

	it("writeFile sends the text, the message and the version it replaces", async () => {
		const { source, calls } = makeSource([{ body: { content: { sha: "n", path: "p" }, commit: { sha: "c" } } }]);
		await source.writeFile("notifications/x.json", "data", {
			message: "m",
			version: "abc",
			repo: "theholocron/.github-private",
		});
		expect(calls[0]).toMatchObject({ method: "PUT" });
		expect(calls[0]?.url).toContain("/repos/theholocron/.github-private/contents/notifications/x.json");
		expect(calls[0]?.body).toEqual({ message: "m", content: Buffer.from("data").toString("base64"), sha: "abc" });
	});

	it("writeFile creates in this repo when no version or repo is given, and a stale version is refused", async () => {
		const created = makeSource([{ body: { content: { sha: "n", path: "p" }, commit: { sha: "c" } } }]);
		await created.source.writeFile("x.json", "d", { message: "m" });
		expect(created.calls[0]?.body).not.toHaveProperty("sha");
		expect(created.calls[0]?.url).toContain("/repos/theholocron/holocron/contents/x.json");
		const stale = makeSource([{ status: 409, body: {} }]);
		await expect(stale.source.writeFile("x.json", "d", { message: "m", version: "old" })).rejects.toMatchObject({
			status: 409,
		});
	});
});

describe("GitHubSource — reads for doctor repo", () => {
	it("getRepoInfo → the description, homepage, branch, topics and settings", async () => {
		const { source } = makeSource([
			{ body: { default_branch: "alpha", full_name: REPO, description: "d", topics: ["a"], has_wiki: false } },
		]);
		expect(await source.getRepoInfo()).toMatchObject({
			description: "d",
			homepage: null,
			defaultBranch: "alpha",
			topics: ["a"],
			settings: { has_wiki: false },
		});
	});

	it("getProperties → the values that are set, by name", async () => {
		const { source, calls } = makeSource([
			{
				body: [
					{ property_name: "lifecycle", value: "active" },
					{ property_name: "holocron_capabilities", value: ["ci"] },
					{ property_name: "unset", value: null },
				],
			},
		]);
		expect(await source.getProperties()).toEqual({ lifecycle: "active", holocron_capabilities: ["ci"] });
		expect(calls[0]?.url).toContain("/properties/values");
	});

	it("listLabels → name, colour and description, an empty one for no description", async () => {
		const { source } = makeSource([
			{
				body: [
					{ name: "bug", color: "d73a4a", description: "x" },
					{ name: "ci", color: "0075ca", description: null },
				],
			},
		]);
		expect(await source.listLabels()).toEqual([
			{ name: "bug", color: "d73a4a", description: "x" },
			{ name: "ci", color: "0075ca", description: "" },
		]);
	});

	it("countIssues → the total of a search scoped to the repository, one item asked for", async () => {
		const { source, calls } = makeSource([{ body: { total_count: 5, items: [] } }]);
		expect(await source.countIssues("is:issue state:open is:blocked")).toBe(5);
		const url = new URL(calls[0]!.url);
		expect(url.pathname).toBe("/search/issues");
		expect(url.searchParams.get("q")).toBe("is:issue state:open is:blocked repo:theholocron/holocron");
		expect(url.searchParams.get("per_page")).toBe("1");
	});

	it("countIssues → lets a refused search (422) reach the caller, and takes a repo override", async () => {
		const { source, calls } = makeSource([{ status: 422, body: { message: "Validation Failed" } }]);
		const err = await source.countIssues("bad:", "o/r").catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as ProviderApiError).status).toBe(422);
		expect(new URL(calls[0]!.url).searchParams.get("q")).toBe("bad: repo:o/r");
	});

	it("listTeamAccess → each team's slug and permission, from the org client when there is one", async () => {
		const { fetch, calls } = stubFetch([{ body: [{ slug: "maintainers", permission: "push", id: 1 }] }]);
		const source = new GitHubSource(createGitHubClient({ token: "pat", fetch: stubFetch([]).fetch }), {
			repo: REPO,
			repoRoot: process.cwd(),
			orgClient: createGitHubClient({ token: "org", fetch }),
		});
		expect(await source.listTeamAccess()).toEqual([{ slug: "maintainers", permission: "push" }]);
		expect(calls[0]?.url).toContain(`/repos/${REPO}/teams`);
	});

	it("listTeamAccess → falls back to the main client without an org token", async () => {
		const { source } = makeSource([{ body: [] }]);
		expect(await source.listTeamAccess()).toEqual([]);
	});

	it("getRulesetDetail → enforcement, rule types and required checks", async () => {
		const { source, calls } = makeSource([
			{ body: { id: 3, name: "r", enforcement: "active", rules: [{ type: "deletion" }] } },
		]);
		expect(await source.getRulesetDetail(3)).toEqual({
			name: "r",
			enforcement: "active",
			ruleTypes: ["deletion"],
			requiredChecks: [],
		});
		expect(calls[0]?.url).toContain("/rulesets/3");
	});

	it("getSecurity → the features GitHub reports", async () => {
		const { source } = makeSource([
			{ body: { default_branch: "main", full_name: REPO } },
			{ status: 204 },
			{ body: { enabled: true } },
			{ body: { enabled: true } },
			{ body: { state: "configured" } },
		]);
		expect(await source.getSecurity()).toMatchObject({ vulnerabilityAlerts: true, codeScanningDefaultSetup: true });
	});
});

describe("GitHubSource pull request methods", () => {
	const OPEN = { ...RAW_PR, state: "open" as const, merged_at: null, draft: true, node_id: "PR_1" };

	it("createPullRequest opens a draft in the plugin's repo, or the repo named", async () => {
		const own = makeSource([{ body: [] }, { status: 201, body: OPEN }]);
		const result = await own.source.createPullRequest({ title: "feat: x", head: "fix/something", base: "alpha" });
		expect(result.created).toBe(true);
		expect(own.calls[1]?.url).toContain("/repos/theholocron/holocron/pulls");
		const other = makeSource([{ body: [OPEN] }]);
		await other.source.createPullRequest({ title: "t", head: "h", base: "alpha" }, "theholocron/other");
		expect(other.calls[0]?.url).toContain("/repos/theholocron/other/pulls");
	});

	it("updatePullRequest changes the title", async () => {
		const { source, calls } = makeSource([{ body: OPEN }]);
		await source.updatePullRequest(42, { title: "fix: y" }, "theholocron/other");
		expect(calls[0]?.method).toBe("PATCH");
		expect(calls[0]?.url).toContain("/repos/theholocron/other/pulls/42");
		const own = makeSource([{ body: OPEN }]);
		await own.source.updatePullRequest(42, { title: "fix: z" });
		expect(own.calls[0]?.url).toContain("/repos/theholocron/holocron/pulls/42");
	});

	it("markReady takes a draft out of draft", async () => {
		const { source } = makeSource([
			{ body: OPEN },
			{ body: { data: { markPullRequestReadyForReview: { pullRequest: { id: "PR_1", isDraft: false } } } } },
		]);
		await expect(source.markReady(42)).resolves.toBe(true);
	});
});

describe("GitHubSource.createRepoFromTemplate", () => {
	const INPUT = { template: "theholocron/node-template", owner: "theholocron", name: "my-lib", description: "A lib" };
	const MADE = {
		id: 9,
		default_branch: "main",
		full_name: "theholocron/my-lib",
		clone_url: "https://github.com/theholocron/my-lib.git",
	};
	const failure = (status: number, body: unknown) => {
		const { source } = makeSource([{ status, body }]);
		return source.createRepoFromTemplate(INPUT).catch((e: unknown) => e);
	};

	it("generates the repository private from the template and returns its name and clone URL on a 201", async () => {
		const { source, calls } = makeSource([{ status: 201, body: MADE }]);
		await expect(source.createRepoFromTemplate(INPUT)).resolves.toEqual({
			fullName: "theholocron/my-lib",
			cloneUrl: "https://github.com/theholocron/my-lib.git",
			created: true,
		});
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toContain("/repos/theholocron/node-template/generate");
		expect(calls[0]?.body).toEqual({ owner: "theholocron", name: "my-lib", private: true, description: "A lib" });
	});

	it("makes a public repository when asked", async () => {
		const { source, calls } = makeSource([{ status: 201, body: MADE }]);
		await source.createRepoFromTemplate({ ...INPUT, private: false });
		expect((calls[0]?.body as { private: boolean }).private).toBe(false);
	});

	it("names the missing permissions on a 403", async () => {
		const err = await failure(403, { message: "Resource not accessible by personal access token" });
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as ProviderApiError).status).toBe(403);
		expect((err as ProviderApiError).message).toMatch(/Administration: write/);
	});

	it("says the template or owner was not found on a 404", async () => {
		const err = await failure(404, { message: "Not Found" });
		expect((err as ProviderApiError).status).toBe(404);
		expect((err as ProviderApiError).message).toMatch(/node-template was not found/);
	});

	it("refuses to overwrite a repository whose name is taken (422)", async () => {
		const err = await failure(422, {
			message: "Repository creation failed.",
			errors: [{ message: "name already exists on this account" }],
		});
		expect((err as ProviderApiError).status).toBe(422);
		expect((err as ProviderApiError).message).toMatch(/theholocron\/my-lib already exists; it was not touched/);
	});
});

describe("GitHubSource relay source webhooks", () => {
	const URL_ = "https://comlink.example/dependabot";
	const input = { source: "dependabot", url: URL_, name: "Dependabot", secret: "chosen" };
	const HOOK = { id: 5, active: true, events: ["dependabot_alert"], config: { url: URL_, content_type: "json" } };

	it("makes a repository's webhook with the repository client", async () => {
		const { source, calls } = makeSource([{ body: [] }, { status: 201, body: HOOK }]);
		const result = await source.ensureRelaySource(input);
		expect(result).toMatchObject({ created: true, secret: "chosen" });
		expect(calls.map((c) => `${c.method} ${new URL(c.url).pathname}`)).toEqual([
			`GET /repos/${REPO}/hooks`,
			`POST /repos/${REPO}/hooks`,
		]);
	});

	it("reads a repository's webhook back", async () => {
		const { source } = makeSource([{ body: [HOOK] }]);
		expect(await source.inspectRelaySource(input)).toMatchObject({ exists: true });
	});

	it("uses the organization client for an organization's webhook", async () => {
		const repoSide = stubFetch([]);
		const orgSide = stubFetch([{ body: [HOOK] }]);
		const source = new GitHubSource(createGitHubClient({ token: "pat", fetch: repoSide.fetch }), {
			repo: REPO,
			repoRoot: process.cwd(),
			orgClient: createGitHubClient({ token: "org-pat", fetch: orgSide.fetch }),
		});
		expect(await source.inspectRelaySource({ ...input, options: { org: "theholocron" } })).toMatchObject({
			exists: true,
		});
		expect(repoSide.calls).toHaveLength(0);
		expect(new URL(orgSide.calls[0]!.url).pathname).toBe("/orgs/theholocron/hooks");
	});

	it("falls back to the repository client for an organization's webhook when there is no organization client", async () => {
		const { source, calls } = makeSource([{ body: [HOOK] }]);
		await source.inspectRelaySource({ ...input, options: { org: "theholocron" } });
		expect(new URL(calls[0]!.url).pathname).toBe("/orgs/theholocron/hooks");
	});
});

describe("GitHubSource — listing, deleting and tagging another repository's files", () => {
	const HEAD = [
		{ body: { default_branch: "main" } },
		{ body: { object: { sha: "c1" } } },
		{ body: { sha: "c1", tree: { sha: "t1" } } },
	];

	it("listFiles lists the files, not the folders, of the default branch, sorted", async () => {
		const { source, calls } = makeSource([
			...HEAD,
			{
				body: {
					sha: "t1",
					truncated: false,
					tree: [
						{ path: "src", type: "tree", sha: "a" },
						{ path: "src/b.ts", type: "blob", sha: "b" },
						{ path: "a.md", type: "blob", sha: "c" },
					],
				},
			},
		]);
		expect(await source.listFiles("theholocron/node-template")).toEqual(["a.md", "src/b.ts"]);
		expect(calls[0]?.url).toContain("/repos/theholocron/node-template");
		expect(calls[3]?.url).toContain("/git/trees/t1?recursive=1");
	});

	it("listFiles reads this repo by default, and refuses a tree GitHub cut short", async () => {
		const { source, calls } = makeSource([...HEAD, { body: { sha: "t1", truncated: true, tree: [] } }]);
		await expect(source.listFiles()).rejects.toThrow(/too large/);
		expect(calls[0]?.url).toContain(`/repos/${REPO}`);
	});

	it("listFiles names a repo it cannot find, and passes any other failure through", async () => {
		const hidden = makeSource([{ status: 404, body: {} }]);
		await expect(hidden.source.listFiles("theholocron/missing-template")).rejects.toThrow(
			/theholocron\/missing-template was not found/
		);
		const broken = makeSource([{ status: 500, body: {} }]);
		await expect(broken.source.listFiles()).rejects.toMatchObject({ status: 500 });
	});

	it("readTree lists the files with their mode and blob sha, sorted, and the commit it read", async () => {
		const { source, calls } = makeSource([
			...HEAD,
			{
				body: {
					sha: "t1",
					truncated: false,
					tree: [
						{ path: "src", type: "tree", mode: "040000", sha: "a" },
						{ path: "sub", type: "commit", mode: "160000", sha: "s" },
						{ path: "src/b.ts", type: "blob", mode: "100755", sha: "b" },
						{ path: "CLAUDE.md", type: "blob", mode: "120000", sha: "l" },
						{ path: "a.md", type: "blob", mode: "100644", sha: "c" },
					],
				},
			},
		]);
		expect(await source.readTree("theholocron/node-template")).toEqual({
			commit: "c1",
			branch: "main",
			entries: [
				{ path: "CLAUDE.md", mode: "120000", sha: "l" },
				{ path: "a.md", mode: "100644", sha: "c" },
				{ path: "src/b.ts", mode: "100755", sha: "b" },
			],
		});
		expect(calls[3]?.url).toContain("/git/trees/t1?recursive=1");
	});

	it("readTree reads this repo by default, and refuses a tree GitHub cut short", async () => {
		const { source, calls } = makeSource([...HEAD, { body: { sha: "t1", truncated: true, tree: [] } }]);
		await expect(source.readTree()).rejects.toThrow(/too large/);
		expect(calls[0]?.url).toContain(`/repos/${REPO}`);
	});

	describe("mergePullRequest", () => {
		it("squashes by default and returns the merge commit", async () => {
			const { source, calls } = makeSource([{ body: { sha: "m1", merged: true, message: "ok" } }]);
			expect(await source.mergePullRequest(7, { title: "t" })).toEqual({ merged: true, commit: "m1" });
			expect(calls[0]?.body).toEqual({ merge_method: "squash", commit_title: "t" });
		});
		it("reports a pull request GitHub will not merge yet instead of throwing, and passes other errors on", async () => {
			const held = makeSource([{ status: 405, body: { message: "Required status checks are expected" } }]);
			expect(await held.source.mergePullRequest(7)).toMatchObject({
				merged: false,
				reason: expect.stringContaining("Required status checks"),
			});
			const broken = makeSource([{ status: 500, body: { message: "boom" } }]);
			await expect(broken.source.mergePullRequest(7)).rejects.toThrow();
		});
	});

	describe("commitFiles", () => {
		const SAVED = [
			{ body: { sha: "b1", url: "u" } },
			{ body: { sha: "b2", url: "u" } },
			{ body: { sha: "t2", truncated: false, tree: [] } },
			{ body: { sha: "c2", tree: { sha: "t2" } } },
			{ body: { ref: "refs/heads/main", object: { sha: "c2" } } },
		];
		const changes = [
			{ path: "bin/run.sh", mode: "100755" as const, content: Buffer.from("#!/bin/sh\n") },
			{ path: "logo.png", mode: "100644" as const, content: Buffer.from([0x89, 0x50, 0, 0xff]) },
			{ path: "old.md", remove: true as const },
		];

		it("makes blobs, one tree on the head's tree, one commit on the head and a plain ref update", async () => {
			const { source, calls } = makeSource([...HEAD, ...SAVED]);
			const result = await source.commitFiles({
				repo: "theholocron/node-template",
				message: "chore: sync",
				changes,
				base: "c1",
			});
			expect(result).toEqual({ committed: true, commit: "c2" });
			expect(calls.map((c) => c.method)).toEqual(["GET", "GET", "GET", "POST", "POST", "POST", "POST", "PATCH"]);
			expect(calls[3]?.url).toContain("/repos/theholocron/node-template/git/blobs");
			expect(calls[3]?.body).toEqual({
				content: Buffer.from("#!/bin/sh\n").toString("base64"),
				encoding: "base64",
			});
			expect(calls[4]?.body).toEqual({
				content: Buffer.from([0x89, 0x50, 0, 0xff]).toString("base64"),
				encoding: "base64",
			});
			expect(calls[5]?.body).toEqual({
				base_tree: "t1",
				tree: [
					{ path: "bin/run.sh", mode: "100755", type: "blob", sha: "b1" },
					{ path: "logo.png", mode: "100644", type: "blob", sha: "b2" },
					{ path: "old.md", mode: "100644", type: "blob", sha: null },
				],
			});
			expect(calls[6]?.body).toEqual({ message: "chore: sync", tree: "t2", parents: ["c1"] });
			expect(calls[7]?.url).toContain("/repos/theholocron/node-template/git/refs/heads/main");
			expect(calls[7]?.body).toEqual({ sha: "c2", force: false });
		});

		it("writes a symbolic link as a 120000 blob of its target, in this repo by default, with no base given", async () => {
			const { source, calls } = makeSource([
				...HEAD,
				{ body: { sha: "b1", url: "u" } },
				{ body: { sha: "t2", truncated: false, tree: [] } },
				{ body: { sha: "c2", tree: { sha: "t2" } } },
				{ body: { ref: "r", object: { sha: "c2" } } },
			]);
			await source.commitFiles({
				message: "m",
				changes: [{ path: "CLAUDE.md", mode: "120000", content: Buffer.from("AGENTS.md") }],
			});
			expect(calls[0]?.url).toContain(`/repos/${REPO}`);
			expect(calls[4]?.body).toMatchObject({ tree: [{ path: "CLAUDE.md", mode: "120000", sha: "b1" }] });
		});

		it("commits on a branch made from the head, leaving the default branch alone", async () => {
			const { source, calls } = makeSource([
				...HEAD,
				{ body: { sha: "b1", url: "u" } },
				{ body: { sha: "t2", truncated: false, tree: [] } },
				{ body: { sha: "c2", tree: { sha: "t2" } } },
				{ status: 404, body: { message: "Not Found" } },
				{ body: { ref: "refs/heads/sync/v1", object: { sha: "c1" } } },
				{ body: { ref: "refs/heads/sync/v1", object: { sha: "c2" } } },
			]);
			const result = await source.commitFiles({
				message: "m",
				changes: [{ path: "a.md", mode: "100644", content: Buffer.from("a") }],
				branch: "sync/v1",
			});
			expect(result).toEqual({ committed: true, commit: "c2" });
			expect(calls[6]?.url).toContain("/git/ref/heads/sync/v1");
			expect(calls[7]?.body).toEqual({ ref: "refs/heads/sync/v1", sha: "c1" });
			expect(calls[8]?.url).toContain("/git/refs/heads/sync/v1");
			expect(calls[8]?.body).toEqual({ sha: "c2", force: false });
		});

		it("puts a leftover branch back at the head before it commits", async () => {
			const { source, calls } = makeSource([
				...HEAD,
				{ body: { sha: "b1", url: "u" } },
				{ body: { sha: "t2", truncated: false, tree: [] } },
				{ body: { sha: "c2", tree: { sha: "t2" } } },
				{ body: { ref: "refs/heads/sync/v1", object: { sha: "old" } } },
				{ body: { ref: "refs/heads/sync/v1", object: { sha: "c1" } } },
				{ body: { ref: "refs/heads/sync/v1", object: { sha: "c2" } } },
			]);
			await source.commitFiles({
				message: "m",
				changes: [{ path: "a.md", mode: "100644", content: Buffer.from("a") }],
				branch: "sync/v1",
			});
			expect(calls[7]?.body).toEqual({ sha: "c1", force: true });
		});

		it("makes no commit and calls nothing when there is nothing to change", async () => {
			const { source, calls } = makeSource([]);
			expect(await source.commitFiles({ message: "m", changes: [] })).toEqual({ committed: false });
			expect(calls).toHaveLength(0);
		});

		it("refuses a branch that moved since it was read, before it writes anything", async () => {
			const { source, calls } = makeSource([...HEAD]);
			await expect(source.commitFiles({ message: "m", changes, base: "c0" })).rejects.toThrow(
				/main moved since it was read \(c0 to c1\); nothing was changed/
			);
			expect(calls).toHaveLength(3);
		});

		it("fails with a clear message when the ref update is refused because the branch moved meanwhile", async () => {
			for (const status of [422, 409]) {
				const { source } = makeSource([
					...HEAD,
					...SAVED.slice(0, 4),
					{ status, body: { message: "Update is not a fast forward" } },
				]);
				await expect(source.commitFiles({ message: "m", changes })).rejects.toThrow(
					/moved while the commit was made.*not a fast-forward.*nothing was changed/
				);
			}
		});

		it("passes any other ref failure through, and says which permission is missing on a 403", async () => {
			const broken = makeSource([...HEAD, ...SAVED.slice(0, 4), { status: 500, body: {} }]);
			await expect(broken.source.commitFiles({ message: "m", changes })).rejects.toMatchObject({ status: 500 });
			const denied = makeSource([...HEAD, { status: 403, body: {} }]);
			await expect(denied.source.commitFiles({ message: "m", changes })).rejects.toThrow(/cannot write files/);
		});

		it("creates blobs in batches when there are many files", async () => {
			const many = Array.from({ length: 10 }, (_, i) => ({
				path: `f${i}.md`,
				mode: "100644" as const,
				content: Buffer.from(String(i)),
			}));
			const { source, calls } = makeSource([
				...HEAD,
				...many.map((_, i) => ({ body: { sha: `b${i}`, url: "u" } })),
				{ body: { sha: "t2", truncated: false, tree: [] } },
				{ body: { sha: "c2", tree: { sha: "t2" } } },
				{ body: { ref: "r", object: { sha: "c2" } } },
			]);
			await source.commitFiles({ message: "m", changes: many });
			expect(calls.filter((c) => c.url.includes("/git/blobs"))).toHaveLength(10);
			expect((calls[13]?.body as { tree: unknown[] }).tree).toHaveLength(10);
		});
	});

	it("deleteFile reads the file's sha and removes it from the repo it is given", async () => {
		const { source, calls } = makeSource([
			{ body: { content: "eA==", encoding: "base64", sha: "abc", name: "a", path: "a" } },
			{ body: { commit: { sha: "c" } } },
		]);
		await source.deleteFile("old.md", { message: "m", repo: "theholocron/node-template" });
		expect(calls[1]?.method).toBe("DELETE");
		expect(calls[1]?.url).toContain("/repos/theholocron/node-template/contents/old.md");
		expect(calls[1]?.body).toEqual({ message: "m", sha: "abc" });
	});

	it("deleteFile does nothing for a file that is already gone, and works on this repo by default", async () => {
		const { source, calls } = makeSource([{ status: 404, body: {} }, { body: { full_name: REPO } }]);
		await source.deleteFile("old.md", { message: "m" });
		expect(calls).toHaveLength(2);
		expect(calls[0]?.url).toContain(`/repos/${REPO}/contents/old.md`);
	});

	it("deleteFile says which permission is missing on a 403, and passes any other failure through", async () => {
		const file = { body: { content: "eA==", encoding: "base64", sha: "abc", name: "a", path: "a" } };
		const denied = makeSource([file, { status: 403, body: {} }]);
		await expect(denied.source.deleteFile("a", { message: "m" })).rejects.toThrow(/cannot write files/);
		const broken = makeSource([file, { status: 500, body: {} }]);
		await expect(broken.source.deleteFile("a", { message: "m" })).rejects.toMatchObject({ status: 500 });
	});

	it("ensureTag makes the tag on the default branch's head", async () => {
		const { source, calls } = makeSource([...HEAD, { status: 404, body: {} }, { body: { ref: "refs/tags/v1" } }]);
		expect(await source.ensureTag("templates-v1.0.0", "theholocron/node-template")).toBe(true);
		expect(calls[3]?.url).toContain("/git/ref/tags/templates-v1.0.0");
		expect(calls[4]?.method).toBe("POST");
		expect(calls[4]?.body).toEqual({ ref: "refs/tags/templates-v1.0.0", sha: "c1" });
	});

	it("ensureTag leaves a tag at the same commit or the same tree alone", async () => {
		const same = makeSource([...HEAD, { body: { object: { sha: "c1" } } }]);
		expect(await same.source.ensureTag("t")).toBe(false);
		expect(same.calls[3]?.url).toContain(`/repos/${REPO}/git/ref/tags/t`);
		const sameTree = makeSource([
			...HEAD,
			{ body: { object: { sha: "c0" } } },
			{ body: { sha: "c0", tree: { sha: "t1" } } },
		]);
		expect(await sameTree.source.ensureTag("t")).toBe(false);
	});

	it("ensureTag refuses to move a tag at other content, and passes any other failure through", async () => {
		const other = makeSource([
			...HEAD,
			{ body: { object: { sha: "c0" } } },
			{ body: { sha: "c0", tree: { sha: "t0" } } },
		]);
		await expect(other.source.ensureTag("t")).rejects.toMatchObject({
			name: "TagConflictError",
			message: expect.stringMatching(/already has the tag t at other content/),
		});
		const broken = makeSource([...HEAD, { status: 500, body: {} }]);
		await expect(broken.source.ensureTag("t")).rejects.toMatchObject({ status: 500 });
	});

	it("moveTag makes a missing tag on the default branch's head", async () => {
		const { source, calls } = makeSource([...HEAD, { status: 404, body: {} }, { body: { ref: "refs/tags/v1" } }]);
		expect(await source.moveTag("templates-v1", "theholocron/node-template")).toBe(true);
		expect(calls[4]?.method).toBe("POST");
		expect(calls[4]?.body).toEqual({ ref: "refs/tags/templates-v1", sha: "c1" });
	});

	it("moveTag leaves a tag already at the head alone", async () => {
		const { source, calls } = makeSource([...HEAD, { body: { object: { sha: "c1" } } }]);
		expect(await source.moveTag("templates-v1")).toBe(false);
		expect(calls).toHaveLength(4);
	});

	it("moveTag moves a tag that is at another commit, with force", async () => {
		const { source, calls } = makeSource([
			...HEAD,
			{ body: { object: { sha: "c0" } } },
			{ body: { ref: "refs/tags/templates-v1" } },
		]);
		expect(await source.moveTag("templates-v1")).toBe(true);
		expect(calls[4]?.method).toBe("PATCH");
		expect(calls[4]?.url).toContain("/git/refs/tags/templates-v1");
		expect(calls[4]?.body).toEqual({ sha: "c1", force: true });
	});

	it("moveTag leaves an annotated tag alone when its commit is the head, following a tag that points at a tag", async () => {
		const { source, calls } = makeSource([
			...HEAD,
			{ body: { object: { sha: "t8", type: "tag" } } },
			{ body: { sha: "t8", object: { sha: "t9", type: "tag" } } },
			{ body: { sha: "t9", object: { sha: "c1", type: "commit" } } },
		]);
		expect(await source.moveTag("templates-v1")).toBe(false);
		expect(calls[4]?.url).toContain("/git/tags/t8");
		expect(calls[5]?.url).toContain("/git/tags/t9");
		expect(calls).toHaveLength(6);
	});

	it("moveTag moves an annotated tag whose commit is not the head", async () => {
		const { source, calls } = makeSource([
			...HEAD,
			{ body: { object: { sha: "t9", type: "tag" } } },
			{ body: { sha: "t9", object: { sha: "c0", type: "commit" } } },
			{ body: { ref: "refs/tags/templates-v1" } },
		]);
		expect(await source.moveTag("templates-v1")).toBe(true);
		expect(calls[5]?.method).toBe("PATCH");
	});

	it("ensureTag leaves an annotated tag alone when its commit is the head", async () => {
		const { source } = makeSource([
			...HEAD,
			{ body: { object: { sha: "t9", type: "tag" } } },
			{ body: { sha: "t9", object: { sha: "c1", type: "commit" } } },
		]);
		expect(await source.ensureTag("t")).toBe(false);
	});

	it("moveTag passes any other failure through", async () => {
		const broken = makeSource([...HEAD, { status: 500, body: {} }]);
		await expect(broken.source.moveTag("t")).rejects.toMatchObject({ status: 500 });
	});
});
