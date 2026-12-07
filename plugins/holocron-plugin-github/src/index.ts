/**
 * `@theholocron/holocron-plugin-github` — entrypoint.
 *
 * Holocron loads a plugin by resolving its package and reading the
 * default export, which is a `Plugin` object declaring which
 * capabilities it implements. The factory for each capability
 * receives plugin-level options from `holocron.config.json` and
 * returns the bound implementation.
 */

import type { Auth, Ci, Environments, Issues, Projects, Secrets, Source } from "@theholocron/cli";
import { connectionProbe, whoamiAction } from "@theholocron/cli";
import { createGitHubClient, type GitHubClient } from "@theholocron/github-client";

import {
	AuthError,
	resolveAdminToken,
	resolveIssuesToken,
	resolveOrgToken,
	resolvePullsToken,
	resolveReadToken,
	resolveSecretsToken,
	type ResolveTokenInput,
	resolveUserSyncToken,
} from "./auth.js";
import { GitHubCi } from "./capabilities/ci.js";
import { commitChecksReader } from "./capabilities/commit-checks.js";
import { GitHubEnvironments } from "./capabilities/environments.js";
import { GitHubIssues, type IssuesOptions } from "./capabilities/issues.js";
import { GitHubProjects } from "./capabilities/projects.js";
import { GitHubSecrets } from "./capabilities/secrets.js";
import { GitHubSource } from "./capabilities/source.js";
import { createBackfillApi } from "./probes/issue-types/github-api.js";
import { issueTypesProbe } from "./probes/issue-types/issue-types.js";
import type { LabelsConfig } from "./probes/issue-types/issue-types.type.js";
import { tokenProbe } from "./probes/token/token.js";
import { TOKEN_RESOLVERS } from "./token-resolvers.js";
import { tokens } from "./tokens.js";
import { verifyToken } from "./verify-token.js";
import { whoamiToken } from "./whoami-token.js";

/** Options for the GitHub plugin. */
export interface GitHubPluginOptions extends ResolveTokenInput {
	/** "owner/name" — e.g., "theholocron/holocron". Required. */
	repo: string;
	/** Absolute path to the working repo root. Used by `source`'s
	 * workflow-file methods. Defaults to `process.cwd()`. */
	repoRoot?: string;
	/** Lifecycle slot → label name. Used by the `issues` capability. */
	labels?: {
		/** Label that marks an issue as in progress. */
		inProgress: string;
		/** Label that marks an issue as in review. */
		inReview: string;
	};
	/** `repo.labels` (the area map), handed in by the loader for the `issue-types` probe. */
	areaLabels?: LabelsConfig;
	/** The organization's issue Types (`issueTypes`, #2512), handed in by the loader: the names a kind is written as. */
	issueTypes?: ReadonlyArray<{ name: string }>;
	/** The token `provider github whoami` describes, by environment variable (default `HOLOCRON_READ_TOKEN`). */
	whoamiToken?: string;
	/** Override base URL for tests. Defaults to https://api.github.com. */
	baseUrl?: string;
	/** Override `fetch` for tests. Defaults to global `fetch`. */
	fetch?: typeof fetch;
}

/** What the capability factories receive: the plugin options, a client, the repo and its root. */
export interface PluginContext {
	/** The plugin options. */
	options: GitHubPluginOptions;
	/** The GitHub client the capability uses. */
	client: GitHubClient;
	/** The repo as `owner/name`. */
	repo: string;
	/** Absolute path to the working repo root. */
	repoRoot: string;
}

// ── Capability factories ──────────────────────────────────────────────

/** Builds the `source` capability; the optional clients cover org-level, user-sync and pull request access. */
export function source(
	ctx: PluginContext,
	orgClient?: GitHubClient,
	userSyncClient?: GitHubClient,
	pullsClient?: GitHubClient
): Source {
	return new GitHubSource(ctx.client, {
		repo: ctx.repo,
		repoRoot: ctx.repoRoot,
		orgClient,
		userSyncClient,
		pullsClient,
		baseUrl: ctx.options.baseUrl,
		fetch: ctx.options.fetch,
	});
}

/** Builds the `secrets` capability; the optional client handles organization secrets. */
export function secrets(ctx: PluginContext, orgClient?: GitHubClient): Secrets {
	return new GitHubSecrets(ctx.client, { repo: ctx.repo }, orgClient);
}

/** Builds the `environments` capability. */
export function environments(ctx: PluginContext): Environments {
	return new GitHubEnvironments(ctx.client, { repo: ctx.repo });
}

/** Builds the `ci` capability. */
export function ci(ctx: PluginContext): Ci {
	return new GitHubCi(ctx.client, { repo: ctx.repo });
}

/** Builds the `issues` capability, passing the lifecycle labels when configured. */
export function issues(ctx: PluginContext, orgClient?: () => GitHubClient | undefined): Issues {
	const opts: IssuesOptions = { repo: ctx.repo };
	if (ctx.options.labels !== undefined) opts.labels = ctx.options.labels;
	if (ctx.options.issueTypes !== undefined) opts.issueTypes = ctx.options.issueTypes;
	if (orgClient) opts.orgClient = orgClient;
	return new GitHubIssues(ctx.client, opts);
}

/** Builds the `projects` capability: GitHub Projects v2 over GraphQL, with items keyed relative to the configured repo. */
export function projects(ctx: PluginContext): Projects {
	return new GitHubProjects(ctx.client.graphql, { repo: ctx.repo }, commitChecksReader(ctx.client));
}

// ── Plugin barrel for the core loader ─────────────────────────────────

/** Creates the plugin, resolving a token per capability when it is first used. */
export function createPlugin(options: GitHubPluginOptions) {
	function makeCtx(resolver: (input: ResolveTokenInput) => string): PluginContext {
		const token = resolver(options);
		const client = createGitHubClient({
			token,
			baseUrl: options.baseUrl,
			fetch: options.fetch,
		});
		return {
			options,
			client,
			repo: options.repo,
			repoRoot: options.repoRoot ?? process.cwd(),
		};
	}

	/** A token, or undefined when that feature token is simply not configured. */
	function tryResolve(resolver: (input: ResolveTokenInput) => string): string | undefined {
		try {
			return resolver(options);
		} catch (err) {
			if (err instanceof AuthError) return undefined;
			throw err;
		}
	}

	/**
	 * Organization secrets need an org-resource-owner token (`github.secrets`);
	 * repo and environment secrets need `github.admin`. Each scope prefers its own
	 * token and falls back to the other, so a setup with only one of them keeps
	 * working, and an explicit `--token` serves both. With neither configured this
	 * fails exactly as the admin-token capabilities do.
	 */
	function makeSecrets(): Secrets {
		const secretsToken = tryResolve(resolveSecretsToken);
		const adminToken = tryResolve(resolveAdminToken);
		if (!secretsToken && !adminToken) resolveAdminToken(options); // throws the familiar AuthError
		const clientFor = (token: string) =>
			createGitHubClient({ token, baseUrl: options.baseUrl, fetch: options.fetch });
		const repoClient = clientFor((adminToken ?? secretsToken)!);
		const orgClient = clientFor((secretsToken ?? adminToken)!);
		return secrets(
			{ options, client: repoClient, repo: options.repo, repoRoot: options.repoRoot ?? process.cwd() },
			orgClient
		);
	}

	/**
	 * Repository settings need the admin token; opening and changing pull requests need only `github.pulls`. Each prefers
	 * its own token and falls back to the other, so a setup with only the admin token keeps working, and an agent that
	 * holds only the pull requests token can still open pull requests (a settings call then answers 403). With neither
	 * configured this fails exactly as the admin-token capabilities do.
	 */
	function makeSource(): Source {
		const adminToken = tryResolve(resolveAdminToken);
		const pullsToken = tryResolve(resolvePullsToken);
		if (!adminToken && !pullsToken) resolveAdminToken(options); // throws the familiar AuthError
		const clientFor = (token: string) =>
			createGitHubClient({ token, baseUrl: options.baseUrl, fetch: options.fetch });
		const repoClient = clientFor((adminToken ?? pullsToken)!);
		// Only a real pulls token makes a pulls client: with none the source uses the repository client, so it knows the
		// pull request calls went out with the admin token and can say so when GitHub answers 403 (#3082).
		const pullsClient = pullsToken ? clientFor(pullsToken) : undefined;
		return source(
			{ options, client: repoClient, repo: options.repo, repoRoot: options.repoRoot ?? process.cwd() },
			makeOrgClient(),
			makeUserSyncClient(),
			pullsClient
		);
	}

	function makeOrgClient(): GitHubClient | undefined {
		try {
			const token = resolveOrgToken(options);
			return createGitHubClient({ token, baseUrl: options.baseUrl, fetch: options.fetch });
		} catch {
			return undefined;
		}
	}

	/** The token for the user-sync files; undefined when it is not configured, and the org token is used instead. */
	function makeUserSyncClient(): GitHubClient | undefined {
		const token = tryResolve(resolveUserSyncToken);
		return token ? createGitHubClient({ token, baseUrl: options.baseUrl, fetch: options.fetch }) : undefined;
	}

	return {
		name: "@theholocron/holocron-plugin-github",
		probes: {
			token: tokenProbe({
				repo: options.repo,
				baseUrl: (options.baseUrl ?? "https://api.github.com").replace(/\/$/, ""),
				fetch: options.fetch ?? fetch,
				resolve: (envName) => TOKEN_RESOLVERS[envName]?.(options),
				tokenNames: Object.keys(TOKEN_RESOLVERS),
			}),
			"issue-types": issueTypesProbe({
				makeApi: (repo) =>
					createBackfillApi(makeCtx(resolveIssuesToken).client, makeCtx(resolveOrgToken).client, repo),
				repo: options.repo,
				config: options.areaLabels ?? {},
			}),
			connection: connectionProbe({
				provider: "GitHub",
				url: options.baseUrl ?? "https://api.github.com",
				fetch: options.fetch,
				token: () => resolveReadToken(options),
				verify: (token) => verifyToken(token, { baseUrl: options.baseUrl, fetch: options.fetch }),
			}),
		},
		whoami: whoamiToken(options, {
			resolvers: TOKEN_RESOLVERS,
			tokens,
			build: (input) =>
				whoamiAction({
					...input,
					verify: (token) => verifyToken(token, { baseUrl: options.baseUrl, fetch: options.fetch }),
				}),
		}),
		capabilities: {
			source: () => makeSource(),
			ci: () => ci(makeCtx(resolveReadToken)),
			secrets: () => makeSecrets(),
			environments: () => environments(makeCtx(resolveAdminToken)),
			issues: () => issues(makeCtx(resolveIssuesToken), makeOrgClient),
			projects: () => projects(makeCtx(resolveOrgToken)),
		},
	};
}

/**
 * One-line hint printed by `holocron new token github` when no token
 * is supplied or the supplied token is rejected.
 */
export const AUTH_HINT =
	"generate fine-grained Personal Access Tokens at https://github.com/settings/tokens " +
	"(one per feature — see docs/tokens.md for required scopes per operation), " +
	"then run: holocron new token github.<feature> <PAT>";

// ── Public re-exports ─────────────────────────────────────────────────

export type { Auth };
export * from "./auth.js";
export { GitHubCi } from "./capabilities/ci.js";
export { GitHubEnvironments } from "./capabilities/environments.js";
export { GitHubIssues } from "./capabilities/issues.js";
export type { CanonicalLabel } from "./capabilities/labels.js";
export { syncLabels } from "./capabilities/labels.js";
export { GitHubProjects, type ProjectsOptions } from "./capabilities/projects.js";
export { GitHubSecrets } from "./capabilities/secrets.js";
export { GitHubSource } from "./capabilities/source.js";
export type { NormalizedTeamEntry, TeamEntry, TeamPermission } from "./capabilities/teams.js";
export { normalizeTeamEntry, syncTeams } from "./capabilities/teams.js";
export { createGitHubClient, type GitHubClientOptions } from "./rest.js";
export { encryptSecret } from "./sodium.js";
export { tokens } from "./tokens.js";
export { verifyToken } from "./verify-token.js";
export type { VerifyTokenFailure, VerifyTokenResult, VerifyTokenSuccess } from "@theholocron/cli";
