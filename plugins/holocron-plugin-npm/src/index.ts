/**
 * `@theholocron/holocron-plugin-npm` — entrypoint.
 *
 * Implements the `registry` capability against the npm registry (`whoami`, `latestVersion`), and exports the token
 * declaration, `verifyToken` and the `token` probe. See the README for auth, config and what an npm token can be
 * checked for.
 */

import type { Registry } from "@theholocron/cli";
import { whoamiAction } from "@theholocron/cli";

import { resolveToken, type ResolveTokenInput, tokens } from "./auth.js";
import { type BaseUrlOptions, registryBaseUrl } from "./base-url.js";
import { NpmRegistry } from "./capabilities/registry.js";
import { tokenProbe } from "./probes/token/token.js";
import { createNpmClient, type NpmClient } from "./rest.js";
import { verifyToken } from "./verify-token.js";

/** Options for the npm plugin: token resolution and test overrides. */
export interface NpmPluginOptions extends ResolveTokenInput, BaseUrlOptions {
	/** Override `fetch` for tests. */
	fetch?: typeof fetch;
}

/** What the plugin's capability and probe share: the options and a lazily built client. */
export interface PluginContext {
	/** The options the plugin was created with. */
	options: NpmPluginOptions;
	/** The resolved token; throws an `AuthError` when none is set. */
	token: () => string;
	/** Builds the client on first call and reuses it; the token is resolved then, not at plugin load. */
	client: () => NpmClient;
}

/** Creates the shared context for the given options; no token is resolved until one is asked for. */
export function createContext(options: NpmPluginOptions = {}): PluginContext {
	let client: NpmClient | undefined;
	const token = () => resolveToken(options);
	return {
		options,
		token,
		client: () =>
			(client ??= createNpmClient({ token: token(), baseUrl: registryBaseUrl(options), fetch: options.fetch })),
	};
}

/** Builds the `registry` capability from a plugin context. */
export function registry(ctx: PluginContext): Registry {
	return new NpmRegistry(ctx.client);
}

/** Creates the npm plugin: the `token` probe, `whoami` and the `registry` capability. */
export function createPlugin(options: NpmPluginOptions = {}) {
	const ctx = createContext(options);
	return {
		name: "@theholocron/holocron-plugin-npm",
		probes: {
			token: tokenProbe({ token: ctx.token, registry: () => registry(ctx) }),
		},
		whoami: whoamiAction({
			provider: "npm",
			token: ctx.token,
			verify: (token) => verifyToken(token, { baseUrl: registryBaseUrl(options), fetch: options.fetch }),
			tokens,
			proveWith: "holocron probe npm token --environment agent",
		}),
		capabilities: {
			registry: () => registry(ctx),
		},
	};
}

/**
 * One-line hint printed by `holocron new token npm` when no token is supplied or the supplied token is rejected.
 */
export const AUTH_HINT =
	"make a stage-only granular access token at https://www.npmjs.com/settings/~/tokens " +
	"(Read and write, the @theholocron scope, 2FA bypass off, a short expiry), then run: holocron new token npm <TOKEN>";

// ── Public re-exports ────────────────────────────────────────────────

export * from "./auth.js";
export { NpmRegistry } from "./capabilities/registry.js";
export { createNpmClient, type NpmClient, type NpmClientOptions } from "./rest.js";
export { verifyToken } from "./verify-token.js";
export type { VerifyTokenFailure, VerifyTokenResult, VerifyTokenSuccess } from "@theholocron/cli";
