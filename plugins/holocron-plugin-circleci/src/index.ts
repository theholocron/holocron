/**
 * `@theholocron/holocron-plugin-circleci`: entrypoint.
 *
 * Implements the `ci` capability against CircleCI's API v2 (spec `tech-circleci-ci-provider`, #3158): it starts a
 * pipeline (the call `holocron cutover ci --to circleci` makes), lists and reads workflows, runs one again and lists its jobs.
 * It is loaded by name, so a repo keeps GitHub as its `ci` provider and still reaches CircleCI. See the README.
 */

import type { Ci } from "@theholocron/cli";
import { connectionProbe, whoamiAction } from "@theholocron/cli";

import { resolveToken, type ResolveTokenInput, tokens } from "./auth.js";
import { CircleciCi } from "./capabilities/ci.js";
import { type CircleciClient, createCircleciClient } from "./rest.js";
import { type CircleciTargetOptions, resolveTarget } from "./target.js";
import { verifyToken } from "./verify-token.js";

/** Options for the CircleCI plugin: token resolution, the project and test overrides. */
export interface CircleciPluginOptions extends ResolveTokenInput, CircleciTargetOptions {
	/** Override base URL for tests. */
	baseUrl?: string;
	/** Override `fetch` for tests. */
	fetch?: typeof fetch;
}

/** What the plugin's capability and probes share: the options and a lazily built client. */
export interface PluginContext {
	/** The options the plugin was created with. */
	options: CircleciPluginOptions;
	/** Builds the client on first call and reuses it; the token is resolved then, not at plugin load. */
	client: () => CircleciClient;
}

/** Creates the shared context for the given options; no token is resolved until `client()` is first called. */
export function createContext(options: CircleciPluginOptions = {}): PluginContext {
	let client: CircleciClient | undefined;
	return {
		options,
		client: () =>
			(client ??= createCircleciClient({
				token: resolveToken(options),
				...(options.baseUrl !== undefined ? { baseUrl: options.baseUrl } : {}),
				...(options.fetch !== undefined ? { fetch: options.fetch } : {}),
			})),
	};
}

/** Builds the `ci` capability from a plugin context. */
export function ci(ctx: PluginContext): Ci {
	return new CircleciCi(ctx.client, resolveTarget(ctx.options), ctx.options.baseUrl);
}

/** Creates the CircleCI plugin: its `connection` probe, `whoami` and the `ci` capability. */
export function createPlugin(options: CircleciPluginOptions = {}) {
	const ctx = createContext(options);
	const verify = (token: string) => verifyToken(token, { baseUrl: options.baseUrl, fetch: options.fetch });
	return {
		name: "@theholocron/holocron-plugin-circleci",
		probes: {
			connection: connectionProbe({
				provider: "CircleCI",
				url: options.baseUrl ?? "https://circleci.com",
				fetch: options.fetch,
				token: () => resolveToken(options),
				verify,
			}),
		},
		// CircleCI reports no expiry or scope for a personal token, so `whoami` has no `lifetime` reader.
		whoami: whoamiAction({ provider: "circleci", token: () => resolveToken(options), verify, tokens }),
		capabilities: {
			ci: () => ci(ctx),
		},
	};
}

/** One-line hint printed by `holocron new token circleci` when no token is supplied or the supplied token is rejected. */
export const AUTH_HINT =
	"create a personal API token at https://app.circleci.com/settings/user/tokens, then run: holocron new token circleci <TOKEN>";

// ── Public re-exports ────────────────────────────────────────────────

export * from "./auth.js";
export { CircleciCi, workflowStatus } from "./capabilities/ci.js";
export { type CircleciClient, type CircleciClientOptions, createCircleciClient } from "./rest.js";
export { type CircleciTarget, type CircleciTargetOptions, projectSlug, resolveTarget } from "./target.js";
export { verifyToken } from "./verify-token.js";
