import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import {
	type CommitFilesInput,
	type CommitFilesResult,
	type EnsureRelaySourceInput,
	type EnsureRelaySourceResult,
	type InspectRelaySourceInput,
	type LabelDef,
	MissingTokenError,
	type PagesConfig,
	ProviderApiError,
	type PullRequest,
	type PullRequestChecks,
	type PullRequestInput,
	type PullRequestPatch,
	type PullRequestResult,
	type PullRequestState,
	type RelaySourceState,
	type RepoFromTemplateInput,
	type RepoFromTemplateResult,
	type RepoRef,
	type RepoSettings,
	type Ruleset,
	type Source,
	type SourceBranch,
	type SourceCheckRun,
	type SourceCheckRunWrite,
	type SourceCommitStatus,
	type SourceFile,
	type SourceRepoInfo,
	type SourceRequiredChecks,
	type SourceRulesetDetail,
	type SourceSecurity,
	type SourceTeamMember,
	type SourceTree,
	type TeamEntry,
	type TeamPermission,
} from "@theholocron/cli";
import { findRootSync } from "@theholocron/fs-utils";
import {
	createGitHubClient,
	type CreatePagesPayload,
	type GitHubClient,
	type UpdatePagesPayload,
} from "@theholocron/github-client";

import { patchCheckRun, postCheckRun, readCheckRuns, readCommitStatuses } from "./check-runs.js";
import {
	commitRepoFiles,
	deleteRepoFile,
	ensureRepoTag,
	listRepoFiles,
	moveRepoTag,
	readRepoFile,
	readRepoTree,
	writeRepoFile,
} from "./files.js";
import { ensureLabels, syncLabels } from "./labels.js";
import {
	addOrgPropertyValues,
	checkPropertyValues,
	getOrgPropertyValues,
	orgHasPropertyDefinitions,
	syncProperties,
} from "./properties.js";
import { readPullRequestChecks, readRequiredPullRequestChecks } from "./pull-request-checks.js";
import { explainPullRequestDenied } from "./pull-request-denied.js";
import { readPullRequestState } from "./pull-request-state.js";
import { createPullRequest, markReady, mergePullRequest, toPullRequest, updatePullRequest } from "./pull-requests.js";
import { readRepoInfo, readSecurity, toRulesetDetail } from "./read-repo.js";
import { ensureRelaySource, inspectRelaySource } from "./relay-source.js";
import { syncTeams } from "./teams.js";
import { syncTopics } from "./topics.js";
import { syncOrgVariables, syncVariables } from "./variables.js";

export interface SourceOptions {
	repo: string;
	repoRoot: string;
	/** Secondary client authenticated with HOLOCRON_ORG_TOKEN for org-scoped operations (teams, custom properties). */
	orgClient?: GitHubClient;
	/** Client for the files that link GitHub accounts to other services (HOLOCRON_USER_SYNC_TOKEN); falls back to the org client. */
	userSyncClient?: GitHubClient;
	/**
	 * Client for the pull request methods (`HOLOCRON_PULLS_TOKEN`, no administration); falls back to the repository
	 * client, so a setup without that token keeps using the admin token.
	 */
	pullsClient?: GitHubClient;
	/** Forwarded to a secondary client created for Pages calls (HOLOCRON_DEPLOY_TOKEN). */
	baseUrl?: string;
	fetch?: typeof fetch;
}

/**
 * The GitHub implementation of the `source` capability: repo settings, rulesets, branch protection, security
 * features and local workflow files.
 */
export class GitHubSource implements Source {
	/** Capability key, always `"source"`. */
	readonly key = "source" as const;
	/** Provider name, always `"github"`. */
	readonly providerName = "github";

	private readonly owner: string;
	private readonly name: string;
	private readonly repo: string;
	private readonly repoRoot: string;
	private readonly workflowDir: string;
	private readonly orgClient?: GitHubClient;
	private readonly userSyncClient?: GitHubClient;
	private readonly pullsClient?: GitHubClient;
	private readonly baseUrl?: string;
	private readonly fetchImpl?: typeof fetch;

	constructor(
		private readonly client: GitHubClient,
		opts: SourceOptions
	) {
		const [owner = "", name = ""] = opts.repo.split("/", 2);
		this.owner = owner;
		this.name = name;
		this.repo = opts.repo;
		// `opts.repoRoot` is whatever --cwd the command was invoked with --
		// a monorepo subpackage directory (e.g. apps/sentinel) for the
		// --cwd-scoped `holocron setup --cwd apps/sentinel` flow, not
		// necessarily the repo root .github/ actually lives at (holocron#1072
		// review). Resolved up to the real git root here, once, so every
		// workflow/repo-file read or write below targets the one real
		// .github/ regardless of which package's config triggered the run --
		// `fallback: "start"` only matters for a repoRoot with no .git
		// anywhere above it (e.g. a test fixture), where it's already root.
		this.repoRoot = findRootSync(opts.repoRoot, ".git", { fallback: "start", realpath: true }) as string;
		this.workflowDir = join(this.repoRoot, ".github", "workflows");
		this.orgClient = opts.orgClient;
		this.userSyncClient = opts.userSyncClient;
		this.pullsClient = opts.pullsClient;
		this.baseUrl = opts.baseUrl;
		this.fetchImpl = opts.fetch;
	}

	/**
	 * Makes the GitHub webhook for a relay source: on one repository with the admin token, or on the organization
	 * (`options.org`) with the organization token. Found by URL, events and `active` brought in line, nothing deleted.
	 */
	async ensureRelaySource(input: EnsureRelaySourceInput): Promise<EnsureRelaySourceResult> {
		return ensureRelaySource(this.relayClient(input), this.repo, input);
	}

	/** Reads the relay source's webhook back, changing nothing. GitHub never returns the secret, so `hasSecret` is left out. */
	async inspectRelaySource(input: InspectRelaySourceInput): Promise<RelaySourceState> {
		return inspectRelaySource(this.relayClient(input), this.repo, input);
	}

	/** The organization token for an organization's webhook, the repository one otherwise. */
	private relayClient(input: InspectRelaySourceInput): GitHubClient {
		return input.options?.org !== undefined ? (this.orgClient ?? this.client) : this.client;
	}

	async whoami(): Promise<{ login: string }> {
		const data = await this.client.user.getCurrentUser();
		return { login: data.login };
	}

	/** Returns the repo's owner, name and default branch. */
	async getRepo(): Promise<RepoRef> {
		const data = await this.client.repos.getRepo(this.repo);
		return { owner: this.owner, name: this.name, defaultBranch: data.default_branch };
	}

	/** Lists the repo's rulesets. */
	async listRulesets(): Promise<Ruleset[]> {
		// GitHubRuleset.enforcement is string; Ruleset.enforcement is a narrower
		// union — safe at runtime since GitHub only returns the three known values.
		return this.client.rulesets.listRulesets(this.repo) as unknown as Promise<Ruleset[]>;
	}

	/** Creates a ruleset from the given payload. */
	async createRuleset(payload: Record<string, unknown>): Promise<Ruleset> {
		return this.client.rulesets.createRuleset(this.repo, payload) as unknown as Promise<Ruleset>;
	}

	/** Updates the ruleset with the given id from the payload. */
	async updateRuleset(id: number, payload: Record<string, unknown>): Promise<Ruleset> {
		return this.client.rulesets.updateRuleset(this.repo, id, payload) as unknown as Promise<Ruleset>;
	}

	/** Updates the repo's settings. */
	async updateRepoSettings(settings: RepoSettings): Promise<void> {
		await this.client.repos.updateRepo(this.repo, settings as Record<string, unknown>);
	}

	async protectBranch(branch: string, payload: Record<string, unknown>): Promise<void> {
		await this.client.branches.protectBranch(this.repo, branch, payload);
	}

	/** Enables Dependabot vulnerability alerts. */
	async enableVulnerabilityAlerts(): Promise<void> {
		await this.client.security.enableVulnerabilityAlerts(this.repo);
	}

	/** Enables Dependabot automated security fixes. */
	async enableAutomatedSecurityFixes(): Promise<void> {
		await this.client.security.enableAutomatedSecurityFixes(this.repo);
	}

	/** Enables secret scanning. */
	async enableSecretScanning(): Promise<void> {
		await this.client.security.enableSecretScanning(this.repo);
	}

	async enableCodeScanning(): Promise<string> {
		const result = await this.client.security.enableCodeScanning(this.repo);
		return `run ${result.run_id}`;
	}

	async disableDefaultCodeScanning(): Promise<void> {
		await this.client.security.disableDefaultCodeScanning(this.repo);
	}

	async enableDependencyGraph(): Promise<void> {
		await this.client.security.enableDependencyGraph(this.repo);
	}

	/** Enables private vulnerability reporting. */
	async enablePrivateVulnerabilityReporting(): Promise<void> {
		await this.client.security.enablePrivateVulnerabilityReporting(this.repo);
	}

	// ── workflow files (local fs) ───────────────────────────────────────

	/** Lists the `.yml` and `.yaml` files in `.github/workflows`, sorted by name; empty when the folder is missing. */
	async listWorkflowFiles(): Promise<string[]> {
		try {
			const entries = await readdir(this.workflowDir);
			return entries.filter((e) => e.endsWith(".yml") || e.endsWith(".yaml")).sort();
		} catch (err) {
			if (isENOENT(err)) return [];
			throw err;
		}
	}

	/** Reads a workflow file's text, or `null` when it does not exist. */
	async readWorkflowFile(name: string): Promise<string | null> {
		try {
			return await readFile(join(this.workflowDir, name), "utf8");
		} catch (err) {
			if (isENOENT(err)) return null;
			throw err;
		}
	}

	/** Writes a workflow file, creating `.github/workflows` first when needed. */
	async writeWorkflowFile(name: string, contents: string): Promise<void> {
		await ensureDir(this.workflowDir);
		await writeFile(join(this.workflowDir, name), contents, "utf8");
	}

	/** Removes a workflow file; a file that is already gone is not an error. */
	async removeWorkflowFile(name: string): Promise<void> {
		try {
			await rm(join(this.workflowDir, name));
		} catch (err) {
			if (isENOENT(err)) return;
			throw err;
		}
	}

	async writeRepoFile(path: string, contents: string): Promise<void> {
		const full = join(this.repoRoot, path);
		await ensureDir(dirname(full));
		await writeFile(full, contents, "utf8");
	}

	async syncLabels(canonical: ReadonlyArray<LabelDef>, stale: ReadonlyArray<string>): Promise<string> {
		return syncLabels(this.client, this.repo, canonical, stale);
	}

	async ensureLabels(labels: ReadonlyArray<LabelDef>): Promise<string> {
		return ensureLabels(this.client, this.repo, labels);
	}

	async syncProperties(values: Record<string, string | string[]>): Promise<string> {
		return syncProperties(this.client, this.repo, values, this.orgClient ?? this.client);
	}

	async orgHasPropertyDefinitions(): Promise<boolean | undefined> {
		return orgHasPropertyDefinitions(this.orgClient ?? this.client, this.repo);
	}

	async getOrgPropertyValues(name: string): Promise<string[] | undefined> {
		return getOrgPropertyValues(this.orgClient ?? this.client, this.repo, name);
	}

	async addOrgPropertyValues(name: string, values: string[]): Promise<string[]> {
		return addOrgPropertyValues(
			this.orgClient ?? this.client,
			this.repo,
			name,
			values,
			this.orgClient !== undefined
		);
	}

	async checkPropertyValues(values: Record<string, string | string[]>): Promise<string[] | undefined> {
		return checkPropertyValues(this.orgClient ?? this.client, this.repo, values);
	}

	async syncTeams(teams: TeamEntry[]): Promise<string> {
		return syncTeams(this.orgClient ?? this.client, this.repo, teams);
	}

	async teamMembers(teamSlug: string, org: string = this.owner): Promise<SourceTeamMember[]> {
		const members = await (this.orgClient ?? this.client).teams.members(org, teamSlug);
		return members.map((m) => ({ id: String(m.id), login: m.login }));
	}

	// Files outside this repo (the links file lives in `.github-private`) use the user-sync token, then the org token.
	async readFile(path: string, repo: string = this.repo): Promise<SourceFile | null> {
		return readRepoFile(this.userSyncClient ?? this.orgClient ?? this.client, repo, path);
	}

	async writeFile(
		path: string,
		content: string,
		opts: { message: string; version?: string; repo?: string }
	): Promise<void> {
		return writeRepoFile(
			this.userSyncClient ?? this.orgClient ?? this.client,
			opts.repo ?? this.repo,
			path,
			content,
			opts
		);
	}

	async syncTopics(topics: string[]): Promise<string> {
		return syncTopics(this.client, this.repo, topics);
	}

	async syncVariables(
		variables: Record<string, string>,
		opts?: { prune?: boolean; dryRun?: boolean }
	): Promise<string> {
		return syncVariables(this.client, this.repo, variables, opts);
	}

	async syncOrgVariables(
		org: string,
		variables: Record<string, { value: string; visibility: "all" | "private" }>,
		opts?: { prune?: boolean; dryRun?: boolean }
	): Promise<string> {
		if (!this.orgClient) {
			throw new Error(
				"organization variables need the org token: set HOLOCRON_ORG_TOKEN or run `holocron new token github.org <token>`"
			);
		}
		return syncOrgVariables(this.orgClient, this.repo, org, variables, opts);
	}

	async listVariables(): Promise<Record<string, string>> {
		const found = await this.client.variables.listVariables(this.repo, { kind: "repo" });
		return Object.fromEntries(found.map((v) => [v.name, v.value]));
	}

	async listOrgVariables(
		org: string
	): Promise<Record<string, { value: string; visibility: "all" | "private" | "selected" }>> {
		if (!this.orgClient) {
			throw new MissingTokenError(
				"organization variables need the org token: set HOLOCRON_ORG_TOKEN or run `holocron new token github.org <token>`"
			);
		}
		const found = await this.orgClient.variables.listVariables(this.repo, { kind: "organization", org });
		return Object.fromEntries(found.map((v) => [v.name, { value: v.value, visibility: v.visibility ?? "all" }]));
	}

	async getRepoInfo(): Promise<SourceRepoInfo> {
		return readRepoInfo(this.client, this.repo);
	}

	async getProperties(): Promise<Record<string, string | string[]>> {
		const found = await this.client.properties.getValues(this.repo);
		return Object.fromEntries(found.flatMap((p) => (p.value === null ? [] : [[p.property_name, p.value]])));
	}

	async listLabels(): Promise<LabelDef[]> {
		const found = await this.client.labels.listLabels(this.repo);
		return found.map((l) => ({ name: l.name, color: l.color, description: l.description ?? "" }));
	}

	async countIssues(query: string, repo?: string): Promise<number> {
		return this.client.issues.countSearch(repo ?? this.repo, query);
	}

	async listTeamAccess(): Promise<Array<{ slug: string; permission: TeamPermission }>> {
		const found = await (this.orgClient ?? this.client).teams.listForRepo(this.repo);
		return found.map((t) => ({ slug: t.slug, permission: t.permission }));
	}

	async getRulesetDetail(id: number): Promise<SourceRulesetDetail> {
		return toRulesetDetail(await this.client.rulesets.getRuleset(this.repo, id));
	}

	async getSecurity(): Promise<SourceSecurity> {
		return readSecurity(this.client, this.repo);
	}

	async syncDescription(description: string): Promise<string> {
		await this.client.repos.updateRepo(this.repo, { description });
		return "description updated";
	}

	async syncHomepage(homepage: string): Promise<string> {
		await this.client.repos.updateRepo(this.repo, { homepage });
		return "homepage updated";
	}

	/** The client for pull request calls: the pull requests token's, else the repository client. */
	private get pullClient(): GitHubClient {
		return this.pullsClient ?? this.client;
	}

	async getPullRequest(number: number, repo?: string): Promise<PullRequest> {
		return toPullRequest(await this.pullClient.pulls.getPullRequest(repo ?? this.repo, number));
	}

	async listPullRequests(state: "open" | "closed", repo?: string): Promise<PullRequest[]> {
		return (await this.pullClient.pulls.listPullRequests(repo ?? this.repo, state)).map(toPullRequest);
	}

	async readPullRequestState(
		number: number,
		repo?: string,
		required?: SourceRequiredChecks
	): Promise<PullRequestState | undefined> {
		return readPullRequestState(this.pullClient, repo ?? this.repo, number, required);
	}

	async listFiles(repo: string = this.repo): Promise<string[]> {
		return listRepoFiles(this.userSyncClient ?? this.orgClient ?? this.client, repo);
	}

	async readTree(repo: string = this.repo): Promise<SourceTree> {
		return readRepoTree(this.userSyncClient ?? this.orgClient ?? this.client, repo);
	}

	async commitFiles(input: CommitFilesInput): Promise<CommitFilesResult> {
		return commitRepoFiles(this.userSyncClient ?? this.orgClient ?? this.client, input.repo ?? this.repo, input);
	}

	async deleteFile(path: string, opts: { message: string; repo?: string }): Promise<void> {
		return deleteRepoFile(this.userSyncClient ?? this.orgClient ?? this.client, opts.repo ?? this.repo, path, opts);
	}

	async ensureTag(tag: string, repo: string = this.repo): Promise<boolean> {
		return ensureRepoTag(this.userSyncClient ?? this.orgClient ?? this.client, repo, tag);
	}

	async moveTag(tag: string, repo: string = this.repo): Promise<boolean> {
		return moveRepoTag(this.userSyncClient ?? this.orgClient ?? this.client, repo, tag);
	}

	async listBranches(repo?: string): Promise<SourceBranch[]> {
		return (await this.client.branches.listBranches(repo ?? this.repo)).map((b) => ({
			name: b.name,
			sha: b.commit.sha,
		}));
	}

	async deleteBranch(name: string, repo?: string): Promise<void> {
		try {
			await this.client.branches.removeBranch(repo ?? this.repo, name);
		} catch (err) {
			// A ref that is already gone is what was asked for: GitHub says 422 "Reference does not exist" (404 for a repo it cannot see is not that).
			if (err instanceof ProviderApiError && err.status === 422 && String(err.details).includes("does not exist"))
				return;
			throw err;
		}
	}

	async listPullRequestCommits(number: number, repo?: string): Promise<string[]> {
		return (await this.pullClient.pulls.listCommits(repo ?? this.repo, number)).map((commit) => commit.sha);
	}

	async listPullRequestFiles(number: number, repo?: string): Promise<string[]> {
		const files = await this.pullClient.pulls.listFiles(repo ?? this.repo, number);
		return [
			...new Set(files.flatMap((f) => (f.previous_filename ? [f.filename, f.previous_filename] : [f.filename]))),
		];
	}

	/** Runs a pull request write, and turns GitHub's bare 403 into one that names the token and the permission (#3082). */
	private async pullWrite<T>(call: () => Promise<T>): Promise<T> {
		try {
			return await call();
		} catch (err) {
			throw explainPullRequestDenied(err, this.pullsClient !== undefined);
		}
	}

	async createPullRequest(input: PullRequestInput, repo?: string): Promise<PullRequestResult> {
		return this.pullWrite(() =>
			createPullRequest(this.pullClient, repo ?? this.repo, input, this.orgClient ?? this.pullClient)
		);
	}

	async updatePullRequest(number: number, patch: PullRequestPatch, repo?: string): Promise<PullRequestResult> {
		return this.pullWrite(() =>
			updatePullRequest(this.pullClient, repo ?? this.repo, number, patch, this.orgClient ?? this.pullClient)
		);
	}

	async mergePullRequest(
		number: number,
		options?: { method?: "merge" | "squash" | "rebase"; title?: string },
		repo?: string
	): Promise<{ merged: boolean; commit?: string; reason?: string }> {
		return this.pullWrite(() => mergePullRequest(this.pullClient, repo ?? this.repo, number, options));
	}

	async markReady(number: number, repo?: string): Promise<boolean> {
		return this.pullWrite(() => markReady(this.pullClient, repo ?? this.repo, number));
	}

	/** Makes the repository with the admin client (the token that creates repositories); a taken name is an error, never an overwrite. */
	async createRepoFromTemplate(input: RepoFromTemplateInput): Promise<RepoFromTemplateResult> {
		const repo = await this.client.repos.generateFromTemplate(input.template, {
			owner: input.owner,
			name: input.name,
			private: input.private,
			description: input.description,
		});
		return { fullName: repo.full_name, cloneUrl: repo.clone_url, created: true };
	}

	async getPullRequestChecks(
		number: number,
		repo?: string,
		required?: SourceRequiredChecks
	): Promise<PullRequestChecks> {
		if (required) return readRequiredPullRequestChecks(this.pullClient, repo ?? this.repo, number, required);
		return readPullRequestChecks(this.pullClient, repo ?? this.repo, number);
	}

	async listCheckRuns(ref: string, repo?: string): Promise<SourceCheckRun[]> {
		return readCheckRuns(this.client, repo ?? this.repo, ref);
	}

	async listCommitStatuses(ref: string, repo?: string): Promise<SourceCommitStatus[]> {
		return readCommitStatuses(this.client, repo ?? this.repo, ref);
	}

	async createCheckRun(sha: string, name: string, write: SourceCheckRunWrite, repo?: string): Promise<number> {
		return postCheckRun(this.client, repo ?? this.repo, sha, name, write);
	}

	async updateCheckRun(id: number, write: SourceCheckRunWrite, repo?: string): Promise<void> {
		return patchCheckRun(this.client, repo ?? this.repo, id, write);
	}

	async configurePages(config: PagesConfig, token: string): Promise<void> {
		const pagesClient = createGitHubClient({
			token,
			baseUrl: this.baseUrl,
			fetch: this.fetchImpl,
		});

		const buildType = config.build === "workflow" ? "workflow" : "legacy";
		const branchSource = config.build === "branch" ? { branch: "gh-pages", path: "/" } : undefined;

		// Enable Pages if not already on.
		const existing = await pagesClient.pages.getPages(this.repo);
		if (!existing) {
			const createPayload: CreatePagesPayload = { build_type: buildType };
			if (branchSource) createPayload.source = branchSource;
			await pagesClient.pages.createPages(this.repo, createPayload);
		}

		// PUT the full desired state so re-runs are idempotent.
		const updatePayload: UpdatePagesPayload = { build_type: buildType };
		if (branchSource) updatePayload.source = branchSource;
		if (config.domain !== undefined) updatePayload.cname = config.domain;
		if (config.https !== undefined) updatePayload.https_enforced = config.https;
		await pagesClient.pages.updatePages(this.repo, updatePayload);
	}
}

function isENOENT(err: unknown): boolean {
	return typeof err === "object" && err !== null && "code" in err && (err as { code?: string }).code === "ENOENT";
}

async function ensureDir(path: string): Promise<void> {
	try {
		const s = await stat(path);
		if (!s.isDirectory()) {
			throw new Error(`${path} exists but is not a directory`);
		}
	} catch (err) {
		if (isENOENT(err)) {
			await mkdir(path, { recursive: true });
			return;
		}
		throw err;
	}
}
