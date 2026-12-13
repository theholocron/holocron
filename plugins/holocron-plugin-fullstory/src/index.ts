import type { Analytics } from "@theholocron/cli";
import { connectionProbe, whoamiAction } from "@theholocron/cli";
import { createFullStoryClient, FULLSTORY_API_URL, type FullStoryClient } from "@theholocron/fullstory-client";

import { resolveToken, type ResolveTokenInput, tokens } from "./auth.js";
import { FullStoryAnalytics } from "./capabilities/analytics.js";
import { verifyToken } from "./verify-token.js";

/** Options for the FullStory plugin: token resolution and test overrides. */
export interface FullStoryPluginOptions extends ResolveTokenInput {
	/** Override the API root for tests. Defaults to `https://api.fullstory.com`. */
	baseUrl?: string;
	/** Override `fetch` for tests. */
	fetch?: typeof fetch;
}

/** What the plugin's capabilities share: the options and a lazily built client. */
export interface PluginContext {
	/** The options the plugin was created with. */
	options: FullStoryPluginOptions;
	/** Builds the FullStory client on first call and reuses it; the token is resolved then, not at plugin load. */
	client: () => FullStoryClient;
}

/** Creates the shared context for the given options; no token is resolved until `client()` is first called. */
export function createContext(options: FullStoryPluginOptions = {}): PluginContext {
	let client: FullStoryClient | undefined;
	return {
		options,
		client: () =>
			(client ??= createFullStoryClient({
				apiKey: resolveToken(options),
				baseUrl: options.baseUrl,
				fetch: options.fetch,
			})),
	};
}

/** Builds the `analytics` capability from a plugin context. */
export function analytics(ctx: PluginContext): Analytics {
	return new FullStoryAnalytics(ctx.client, () => resolveToken(ctx.options));
}

/** Creates the FullStory plugin: a `connection` probe, `whoami` and the `analytics` capability. */
export function createPlugin(options: FullStoryPluginOptions = {}) {
	const ctx = createContext(options);
	return {
		name: "@theholocron/holocron-plugin-fullstory",
		probes: {
			connection: connectionProbe({
				provider: "FullStory",
				url: options.baseUrl ?? FULLSTORY_API_URL,
				fetch: options.fetch,
				token: () => resolveToken(options),
				verify: (token) => verifyToken(token, { baseUrl: options.baseUrl, fetch: options.fetch }),
			}),
		},
		// No `lifetime`: FullStory exposes neither an API key's expiry nor its creation time to the key, so the
		// rotation row says it is not exposed. No `mintToken` either: a key is made in FullStory's settings.
		whoami: whoamiAction({
			provider: "fullstory",
			token: () => resolveToken(options),
			verify: (token) => verifyToken(token, { baseUrl: options.baseUrl, fetch: options.fetch }),
			tokens,
		}),
		capabilities: {
			analytics: () => analytics(ctx),
		},
	};
}

/** One-line hint shown by `holocron new token fullstory` when no token is given or the token is rejected. */
export const AUTH_HINT =
	"create an API key in FullStory under Settings, Integrations, API keys (a Standard key is enough), " +
	"then run: holocron new token fullstory <KEY>";

// ── Public re-exports ────────────────────────────────────────────────

export * from "./auth.js";
export { FullStoryAnalytics } from "./capabilities/analytics.js";
export { dataCenterOf, orgLabel } from "./data-center.js";
export { verifyToken } from "./verify-token.js";
export type { VerifyTokenFailure, VerifyTokenResult, VerifyTokenSuccess } from "@theholocron/cli";
export {
	createFullStoryClient,
	type FullStoryClient,
	type FullStoryClientOptions,
	type FullStoryQuotas,
} from "@theholocron/fullstory-client";
