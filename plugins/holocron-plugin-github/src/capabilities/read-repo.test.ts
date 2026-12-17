import { createGitHubClient, type GitHubClient } from "@theholocron/github-client";
import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { readRepoInfo, readSecurity, toRulesetDetail } from "./read-repo.js";

const REPO = "theholocron/test-repo";
const client = (responses: Parameters<typeof stubFetch>[0]) =>
	createGitHubClient({ token: "pat", fetch: stubFetch(responses).fetch });

describe("readRepoInfo", () => {
	it("reports the description, homepage, topics and the settings GitHub returns", async () => {
		const info = await readRepoInfo(
			client([
				{
					body: {
						default_branch: "alpha",
						full_name: REPO,
						description: "d",
						homepage: "https://x.dev",
						topics: ["a"],
						allow_squash_merge: true,
						squash_merge_commit_title: "PR_TITLE",
						squash_merge_commit_message: "PR_BODY",
						has_wiki: false,
					},
				},
			]),
			REPO
		);
		expect(info).toEqual({
			description: "d",
			homepage: "https://x.dev",
			defaultBranch: "alpha",
			topics: ["a"],
			settings: {
				default_branch: "alpha",
				allow_squash_merge: true,
				squash_merge_commit_title: "PR_TITLE",
				squash_merge_commit_message: "PR_BODY",
				has_wiki: false,
			},
		});
	});

	it("falls back to null and no topics when GitHub returns none", async () => {
		const info = await readRepoInfo(client([{ body: { default_branch: "main", full_name: REPO } }]), REPO);
		expect(info).toEqual({
			description: null,
			homepage: null,
			defaultBranch: "main",
			topics: [],
			settings: { default_branch: "main" },
		});
	});
});

describe("toRulesetDetail", () => {
	it("reads the review settings, the strict policy and the bypass actors", () => {
		expect(
			toRulesetDetail({
				id: 1,
				name: "r",
				enforcement: "active",
				bypass_actors: [
					{ actor_id: 4, actor_type: "RepositoryRole", bypass_mode: "always" },
					{ actor_id: null, actor_type: "OrganizationAdmin", bypass_mode: "pull_request" },
				],
				rules: [
					{
						type: "pull_request",
						parameters: {
							dismiss_stale_reviews_on_push: true,
							require_extra_approval_for_unattributed_changes: false,
							dismissal_restriction: {
								enabled: false,
								allowed_actors: [{ actor_id: 9, actor_type: "Team" }],
							},
						},
					},
					{
						type: "required_status_checks",
						parameters: { required_status_checks: [], strict_required_status_checks_policy: true },
					},
				],
			})
		).toMatchObject({
			pullRequest: {
				dismissStaleReviewsOnPush: true,
				requireExtraApprovalForUnattributedChanges: false,
				dismissalRestriction: { enabled: false, allowedActors: [{ actorId: 9, actorType: "Team" }] },
			},
			strictRequiredStatusChecks: true,
			bypassActors: [
				{ actorId: 4, actorType: "RepositoryRole", bypassMode: "always" },
				{ actorType: "OrganizationAdmin", bypassMode: "pull_request" },
			],
		});
	});

	it("reads the allowed merge methods, and leaves them out when the rule has none (#3348)", () => {
		const rule = (parameters: Record<string, unknown>) => ({
			id: 1,
			name: "r",
			enforcement: "active",
			rules: [{ type: "pull_request", parameters }],
		});
		expect(toRulesetDetail(rule({ allowed_merge_methods: ["squash"] })).pullRequest).toEqual({
			allowedMergeMethods: ["squash"],
		});
		expect(toRulesetDetail(rule({})).pullRequest).toBeUndefined();
	});

	it("reads a dismissal restriction with no actors and an actor with no id", () => {
		const rule = (restriction: unknown) => ({
			id: 1,
			name: "r",
			enforcement: "active",
			rules: [{ type: "pull_request", parameters: { dismissal_restriction: restriction } }],
		});
		expect(toRulesetDetail(rule({ enabled: true }))).toMatchObject({
			pullRequest: { dismissalRestriction: { enabled: true, allowedActors: [] } },
		});
		expect(
			toRulesetDetail(
				rule({ enabled: true, allowed_actors: [{ actor_id: null, actor_type: "OrganizationAdmin" }] })
			)
		).toMatchObject({
			pullRequest: { dismissalRestriction: { allowedActors: [{ actorType: "OrganizationAdmin" }] } },
		});
	});

	it("lists the rule types and the required check contexts", () => {
		expect(
			toRulesetDetail({
				id: 1,
				name: "r",
				enforcement: "active",
				rules: [
					{ type: "deletion" },
					{ type: "required_status_checks", parameters: { required_status_checks: [{ context: "DCO" }] } },
				],
			})
		).toEqual({
			name: "r",
			enforcement: "active",
			ruleTypes: ["deletion", "required_status_checks"],
			requiredChecks: ["DCO"],
		});
	});

	it("reads the app a required check is pinned to, and only when one is", () => {
		const detail = toRulesetDetail({
			id: 1,
			name: "r",
			enforcement: "active",
			rules: [
				{
					type: "required_status_checks",
					parameters: {
						required_status_checks: [
							{ context: "DCO" },
							{ context: "ci / Required checks", integration_id: 42 },
						],
					},
				},
			],
		});
		expect(detail.requiredChecks).toEqual(["DCO", "ci / Required checks"]);
		expect(detail.requiredCheckSources).toEqual({ "ci / Required checks": 42 });
	});

	it("reports the refs the ruleset applies to, when GitHub does", () => {
		const detail = toRulesetDetail({
			id: 1,
			name: "r",
			enforcement: "active",
			conditions: { ref_name: { include: ["refs/heads/alpha"], exclude: [] } },
		});
		expect(detail.includes).toEqual(["refs/heads/alpha"]);
	});

	it("has no rules and no checks when there are none", () => {
		expect(toRulesetDetail({ id: 1, name: "r", enforcement: "disabled" })).toEqual({
			name: "r",
			enforcement: "disabled",
			ruleTypes: [],
			requiredChecks: [],
		});
		expect(
			toRulesetDetail({ id: 1, name: "r", enforcement: "active", rules: [{ type: "required_status_checks" }] })
				.requiredChecks
		).toEqual([]);
	});
});

describe("readSecurity", () => {
	it("reports every feature GitHub answers for", async () => {
		const security = await readSecurity(
			client([
				{
					body: {
						default_branch: "main",
						full_name: REPO,
						security_and_analysis: {
							secret_scanning: { status: "enabled" },
							secret_scanning_push_protection: { status: "disabled" },
						},
					},
				},
				{ status: 204 },
				{ body: { enabled: true } },
				{ body: { enabled: false } },
				{ body: { state: "not-configured" } },
			]),
			REPO
		);
		expect(security).toEqual({
			vulnerabilityAlerts: true,
			automatedSecurityFixes: true,
			secretScanning: true,
			secretScanningPushProtection: false,
			privateVulnerabilityReporting: false,
			codeScanningDefaultSetup: false,
		});
	});

	it("leaves out what GitHub refuses to report", async () => {
		const refuse = { status: 403, body: { message: "no" } };
		const security = await readSecurity(
			client([
				{ body: { default_branch: "main", full_name: REPO } },
				refuse,
				refuse,
				refuse,
				{ body: { state: "configured" } },
			]),
			REPO
		);
		expect(security).toEqual({ codeScanningDefaultSetup: true });
	});

	it("is empty when GitHub refuses every read", async () => {
		const refuse = { status: 403, body: { message: "no" } };
		await expect(readSecurity(client([refuse, refuse, refuse, refuse, refuse]), REPO)).resolves.toEqual({});
	});

	it("rethrows an error that is not GitHub's answer", async () => {
		const boom = () => Promise.reject(new Error("boom"));
		const broken = {
			repos: { getRepo: boom },
			security: {
				vulnerabilityAlertsEnabled: boom,
				automatedSecurityFixesEnabled: boom,
				privateVulnerabilityReportingEnabled: boom,
				codeScanningDefaultSetupState: boom,
			},
		} as unknown as GitHubClient;
		await expect(readSecurity(broken, REPO)).rejects.toThrow("boom");
	});
});
