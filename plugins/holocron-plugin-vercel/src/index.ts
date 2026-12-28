/**
 * `@theholocron/holocron-plugin-vercel` — entrypoint.
 *
 * Implements the `deployment` and `flags` capabilities against Vercel's REST API.
 * See README for auth + config docs.
 */

import type { BranchDomain, Deployment, Flags, MintTokenInput, RevokeTokenInput } from "@theholocron/cli";
import { connectionProbe, previewDomainPattern, resolveValue, whoamiAction } from "@theholocron/cli";
import { PREFIX } from "@theholocron/env-utils/lookup";

import { resolveToken, type ResolveTokenInput, tokens } from "./auth.js";
import { VercelDeployment } from "./capabilities/deployment.js";
import { VercelFlags } from "./capabilities/flags.js";
import { mintVercelToken } from "./mint-token.js";
import { tokenProbe } from "./probes/token/token.js";
import { readVercelTokenId } from "./read-token-id.js";
import { readUsage } from "./read-usage.js";
import { createVercelClient, type VercelClient } from "./rest.js";
import { revokeVercelToken } from "./revoke-token.js";
import { tokenLifetime } from "./token-lifetime.js";
import { verifyToken } from "./verify-token.js";

/** Options for the Vercel plugin: token resolution, team, defaults for new projects and test overrides. */
export interface VercelPluginOptions extends ResolveTokenInput {
	/**
	 * Vercel team id. Set when working with a team-owned project. Left out, it is read as `HOLOCRON_VERCEL_TEAM_ID` then
	 * `VERCEL_TEAM_ID` from the environment or a `credentials` provider (1Password), so no one types it.
	 */
	teamId?: string;
	/** Default framework slug for new project creates. Defaults to "nextjs". */
	defaultFramework?: string;
	/** Custom domain that `holocron setup` should attach to the Vercel project. */
	domain?: string;
	/** Hosts that serve one git branch's latest preview (`{ domain, gitBranch }`); `holocron setup` assigns each to the project. */
	branchDomains?: BranchDomain[];
	/** The pattern of the host each pull request's preview is served at, `<branch-slug>-<app>.<zone>`; checked when the plugin loads. */
	previewDomain?: string;
	/** The Vercel project that holds each app's feature flags (`flags` capability), by app name; an app not listed uses its own name. */
	flagProjects?: Record<string, string>;
	/** Override base URL for tests. */
	baseUrl?: string;
	/** Override `fetch` for tests. */
	fetch?: typeof fetch;
}

/** What the plugin's capabilities share: the options and a lazily built client. */
export interface PluginContext {
	/** The options the plugin was created with. */
	options: VercelPluginOptions;
	/** Builds the Vercel client on first call and reuses it; the token is resolved then, not at plugin load. */
	client: () => VercelClient;
}

/** Creates the shared context for the given options; no token is resolved until `client()` is first called. */
export function createContext(options: VercelPluginOptions = {}): PluginContext {
	let client: VercelClient | undefined;
	return {
		options,
		client: () =>
			(client ??= createVercelClient({
				token: resolveToken(options),
				teamId: options.teamId ?? resolveValue(["VERCEL_TEAM_ID"], options.env, { prefix: PREFIX }),
				baseUrl: options.baseUrl,
				fetch: options.fetch,
			})),
	};
}

/** Builds the `deployment` capability from a plugin context, passing on `defaultFramework` and `domain` when set. */
export function deployment(ctx: PluginContext): Deployment {
	const opts: ConstructorParameters<typeof VercelDeployment>[1] = {};
	if (ctx.options.defaultFramework !== undefined) {
		opts.defaultFramework = ctx.options.defaultFramework;
	}
	if (ctx.options.domain !== undefined) {
		opts.domain = ctx.options.domain;
	}
	if (ctx.options.branchDomains !== undefined) {
		opts.branchDomains = ctx.options.branchDomains;
	}
	if (ctx.options.previewDomain !== undefined) {
		opts.previewDomain = previewDomainPattern(
			ctx.options.previewDomain,
			"deployment option `previewDomain`"
		).pattern;
	}
	return new VercelDeployment(ctx.client, opts);
}

/** Builds the `flags` capability from a plugin context, passing on `flagProjects` when set. */
export function flags(ctx: PluginContext): Flags {
	return new VercelFlags(ctx.client, ctx.options.flagProjects ? { projects: ctx.options.flagProjects } : {});
}

/** Creates the Vercel plugin: `connection` and `token` probes, `usage` (what the team is billed) and the `deployment` capability. */
export function createPlugin(options: VercelPluginOptions = {}) {
	const ctx = createContext(options);
	return {
		name: "@theholocron/holocron-plugin-vercel",
		probes: {
			connection: connectionProbe({
				provider: "Vercel",
				url: options.baseUrl ?? "https://api.vercel.com",
				fetch: options.fetch,
				token: () => resolveToken(options),
				verify: (token) => verifyToken(token, { baseUrl: options.baseUrl, fetch: options.fetch }),
			}),
			token: tokenProbe({
				client: ctx.client,
				token: () => resolveToken(options),
				verify: (token) => verifyToken(token, { baseUrl: options.baseUrl, fetch: options.fetch }),
			}),
		},
		whoami: whoamiAction({
			provider: "vercel",
			token: () => resolveToken(options),
			verify: (token) => verifyToken(token, { baseUrl: options.baseUrl, fetch: options.fetch }),
			tokens,
			lifetime: (token) => tokenLifetime(token, options),
		}),
		mintToken: (input: MintTokenInput) =>
			mintVercelToken(input, { token: resolveToken(options), baseUrl: options.baseUrl, fetch: options.fetch }),
		revokeToken: (input: RevokeTokenInput) =>
			revokeVercelToken(input, { token: resolveToken(options), baseUrl: options.baseUrl, fetch: options.fetch }),
		usage: readUsage(ctx.client),
		readTokenId: () => readVercelTokenId(resolveToken(options), { baseUrl: options.baseUrl, fetch: options.fetch }),
		capabilities: {
			deployment: () => deployment(ctx),
			flags: () => flags(ctx),
		},
	};
}

/**
 * One-line hint printed by `holocron new token vercel` when no token
 * is supplied or the supplied token is rejected.
 */
export const AUTH_HINT =
	"generate a Vercel Personal Access Token at https://vercel.com/account/tokens " +
	"(scope: Full Account for team ops), then run: holocron new token vercel <PAT>";

// ── Public re-exports ────────────────────────────────────────────────

export * from "./auth.js";
export { VercelDeployment } from "./capabilities/deployment.js";
export { VercelFlags } from "./capabilities/flags.js";
export type { VercelClient } from "./rest.js";
export { createVercelClient, type VercelClientOptions } from "./rest.js";
export { verifyToken } from "./verify-token.js";
export type { VerifyTokenFailure, VerifyTokenResult, VerifyTokenSuccess } from "@theholocron/cli";
