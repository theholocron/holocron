/**
 * `@theholocron/holocron-plugin-doppler` — entrypoint.
 *
 * Implements the `vault` capability against Doppler's REST API. Also
 * exports `verifyToken` + `AUTH_HINT` for `holocron check token`. See README
 * for auth + config docs.
 */

import type { MintTokenInput, RevokeTokenInput, Vault } from "@theholocron/cli";
import { connectionProbe, whoamiAction } from "@theholocron/cli";

import { resolveToken, type ResolveTokenInput, tokens } from "./auth.js";
import { DopplerVault, type DopplerVaultOptions } from "./capabilities/vault.js";
import { mintDopplerToken } from "./mint-token.js";
import { createDopplerClient, type DopplerClient } from "./rest.js";
import { revokeDopplerToken } from "./revoke-token.js";
import { verifyToken } from "./verify-token.js";

/** Options for the Doppler plugin: the token lookup inputs plus the default project and config. */
export interface DopplerPluginOptions extends ResolveTokenInput, DopplerVaultOptions {
	/**
	 * The config each layer's service token is scoped to, by layer (`{ ci: "ci", prod: "prd" }`), for
	 * `holocron provider doppler token` and `revoke`. The project is the plugin's `project` option.
	 */
	configs?: Record<string, string>;
	/** Override base URL for tests. */
	baseUrl?: string;
	/** Override `fetch` for tests. */
	fetch?: typeof fetch;
}

/** Shared state for one Doppler plugin instance: its options and a lazily created client. */
export interface PluginContext {
	/** The options the plugin was created with. */
	options: DopplerPluginOptions;
	/** Returns the memoized Doppler client; the token is resolved on the first call, not at plugin load. */
	client: () => DopplerClient;
}

/** Builds the plugin context from its options. */
export function createContext(options: DopplerPluginOptions): PluginContext {
	let client: DopplerClient | undefined;
	return {
		options,
		client: () =>
			(client ??= createDopplerClient({
				token: resolveToken(options),
				baseUrl: options.baseUrl,
				fetch: options.fetch,
			})),
	};
}

/** Builds the `vault` capability for the context's default project and config. */
export function vault(ctx: PluginContext): Vault {
	return new DopplerVault(ctx.client, { project: ctx.options.project, config: ctx.options.config });
}

/** Creates the Doppler plugin: its `connection` probe and the `vault` capability. */
export function createPlugin(options: DopplerPluginOptions) {
	const ctx = createContext(options);
	return {
		name: "@theholocron/holocron-plugin-doppler",
		probes: {
			connection: connectionProbe({
				provider: "Doppler",
				url: options.baseUrl ?? "https://api.doppler.com",
				fetch: options.fetch,
				token: () => resolveToken(options),
				verify: (token) => verifyToken(token, { baseUrl: options.baseUrl, fetch: options.fetch }),
			}),
		},
		// Doppler's `/v3/me` does not report when a token was made or expires, so there is no `lifetime` reader and the
		// rotation row says the vendor does not expose it.
		whoami: whoamiAction({
			provider: "doppler",
			token: () => resolveToken(options),
			verify: (token) => verifyToken(token, { baseUrl: options.baseUrl, fetch: options.fetch }),
			tokens,
		}),
		// Makes a service token (a personal token cannot make a personal token), scoped to `project` and the layer's config
		// from `configs`. See `mintDopplerToken`.
		mintToken: (input: MintTokenInput) =>
			mintDopplerToken(input, { project: options.project, configs: options.configs, client: ctx.client }),
		// The call is made with the personal token, which is never a service token, so the id is never the token in use.
		revokeToken: (input: RevokeTokenInput) =>
			revokeDopplerToken(input, { project: options.project, configs: options.configs, client: ctx.client }),
		capabilities: {
			vault: () => vault(ctx),
		},
	};
}

/**
 * One-line hint shown by `holocron new token doppler` when no token is
 * supplied or when the supplied token is rejected.
 */
export const AUTH_HINT =
	"install the Doppler CLI (`brew install dopplerhq/cli/doppler`), run `doppler login`, then " +
	"`holocron new token doppler $(doppler configure get token --plain)`";

// ── Public re-exports ────────────────────────────────────────────────

export * from "./auth.js";
export { DopplerVault } from "./capabilities/vault.js";
export { SERVICE_EXPECTED } from "./expectations.js";
export { type DopplerServiceTokenOptions, mintDopplerToken } from "./mint-token.js";
export { createDopplerClient, type DopplerClientOptions } from "./rest.js";
export { revokeDopplerToken } from "./revoke-token.js";
export { verifyToken } from "./verify-token.js";
export type { VerifyTokenFailure, VerifyTokenResult, VerifyTokenSuccess } from "@theholocron/cli";
