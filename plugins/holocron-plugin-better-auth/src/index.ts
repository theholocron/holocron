/**
 * `@theholocron/holocron-plugin-better-auth` — entrypoint.
 *
 * Implements the `auth` capability against an application's own Better Auth admin API (Better Auth is self-hosted,
 * so there is no vendor API). See the README and spec `tech-better-auth-provider`.
 */

import type { Auth } from "@theholocron/cli";
import { connectionProbe, whoamiAction } from "@theholocron/cli";

import { findBaseUrl, resolveBaseUrl, resolveToken, type ResolveTokenInput, tokens } from "./auth.js";
import { BetterAuthAuth } from "./capabilities/auth.js";
import { type BetterAuthClient, createBetterAuthClient } from "./rest.js";
import { verifyToken } from "./verify-token.js";

/** Options for the Better Auth plugin: the token lookup inputs, where the application is, and test overrides. */
export interface BetterAuthPluginOptions extends ResolveTokenInput {
	/** The application's own address (its `BETTER_AUTH_URL`). Without it `HOLOCRON_BETTER_AUTH_URL` and `BETTER_AUTH_URL` are read. */
	baseUrl?: string;
	/** The path the application serves Better Auth under. Defaults to `/api/auth`. */
	basePath?: string;
	/** Override `fetch` for tests. */
	fetch?: typeof fetch;
}

/** Shared state for one Better Auth plugin instance: its options and a lazily created client. */
export interface PluginContext {
	/** The options the plugin was created with. */
	options: BetterAuthPluginOptions;
	/** Returns the memoized client; the key and the address are resolved on the first call, not at plugin load. */
	client: () => BetterAuthClient;
	/** The application's address, resolved on demand; throws `AuthError` when none is set. */
	baseUrl: () => string;
}

/** Builds the plugin context from its options. */
export function createContext(options: BetterAuthPluginOptions = {}): PluginContext {
	let client: BetterAuthClient | undefined;
	const baseUrl = () => resolveBaseUrl(options);
	return {
		options,
		baseUrl,
		client: () =>
			(client ??= createBetterAuthClient({
				token: resolveToken(options),
				url: baseUrl(),
				basePath: options.basePath,
				fetch: options.fetch,
			})),
	};
}

/** Builds the `auth` capability for the context. */
export function auth(ctx: PluginContext): Auth {
	return new BetterAuthAuth(ctx.client, ctx.baseUrl);
}

/** Creates the Better Auth plugin: its `connection` probe, its `whoami` and the `auth` capability. */
export function createPlugin(options: BetterAuthPluginOptions = {}) {
	const ctx = createContext(options);
	const verify = (token: string) =>
		verifyToken(token, { baseUrl: ctx.baseUrl(), basePath: options.basePath, fetch: options.fetch });
	return {
		name: "@theholocron/holocron-plugin-better-auth",
		probes: {
			connection: connectionProbe({
				provider: "Better Auth",
				url: findBaseUrl(options),
				fetch: options.fetch,
				token: () => resolveToken(options),
				verify,
			}),
		},
		whoami: whoamiAction({
			provider: "better-auth",
			token: () => resolveToken(options),
			verify,
			tokens,
		}),
		capabilities: {
			auth: () => auth(ctx),
		},
	};
}

/**
 * One-line hint printed by `holocron new token better-auth` when no token is supplied or the supplied token is
 * rejected. The key is an API key of an admin user (API-key plugin with `enableSessionForAPIKeys`), never the
 * application's `BETTER_AUTH_SECRET`.
 */
export const AUTH_HINT =
	"make an API key for an admin user of your application (API-key plugin with enableSessionForAPIKeys), " +
	"then run: holocron new token better-auth <KEY>. Do NOT use BETTER_AUTH_SECRET: it signs your sessions.";

// ── Public re-exports ────────────────────────────────────────────────

export * from "./auth.js";
export { BetterAuthAuth, ENV_KEYS } from "./capabilities/auth.js";
export { type BetterAuthClientOptions, createBetterAuthClient } from "./rest.js";
export { verifyToken } from "./verify-token.js";
export type { VerifyTokenFailure, VerifyTokenResult, VerifyTokenSuccess } from "@theholocron/cli";
