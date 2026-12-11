/**
 * `@theholocron/holocron-plugin-circleci`: entrypoint.
 *
 * Implements the `ci` capability against CircleCI's API v2 (spec `tech-circleci-ci-provider`, #3158): it starts a
 * pipeline (the call `holocron cutover ci --to circleci` makes), lists and reads workflows, runs one again, lists its jobs,
 * and reads and changes the project's environment variables (the backup switch of `holocron update ci`).
 * It also implements `secrets` over the project's environment variables (`holocron sync secrets`, #3160). It is loaded
 * by name, so a repo keeps GitHub as its `ci` and `secrets` provider and still reaches CircleCI. See the README.
 */

import type { Ci, Secrets } from "@theholocron/cli";
import { connectionProbe, resolveValue, whoamiAction } from "@theholocron/cli";
import { PREFIX } from "@theholocron/env-utils/lookup";

import { resolveToken, type ResolveTokenInput, tokens } from "./auth.js";
import { CircleciCi } from "./capabilities/ci.js";
import { CircleciSecrets } from "./capabilities/secrets.js";
import { readInfoSlug } from "./info-slug.js";
import { type CircleciClient, createCircleciClient } from "./rest.js";
import { type CircleciTargetOptions, resolveTarget } from "./target.js";
import { verifyToken } from "./verify-token.js";

/** Options for the CircleCI plugin: token resolution, the project and test overrides. */
export interface CircleciPluginOptions extends ResolveTokenInput, CircleciTargetOptions {
	/** Override base URL for tests. */
	baseUrl?: string;
	/** Override `fetch` for tests. */
	fetch?: typeof fetch;
	/** The repository's folder, which the CLI passes: where `.circleci/info.yml` is read from. */
	repoRoot?: string;
	/**
	 * The pipeline definition a GitHub App project's run uses. Default: `HOLOCRON_CIRCLECI_PIPELINE_DEFINITION`, then the
	 * project's own definition when it has one.
	 */
	pipelineDefinition?: string;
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

const value = (options: CircleciPluginOptions, name: string) => resolveValue([name], options.env, { prefix: PREFIX });

/** The project: the option, `.circleci/info.yml`, `HOLOCRON_CIRCLECI_PROJECT`, then the repository's name. */
function pluginTarget(options: CircleciPluginOptions) {
	const projectSlug = options.projectSlug ?? readInfoSlug(options.repoRoot) ?? value(options, "CIRCLECI_PROJECT");
	return resolveTarget({ ...options, ...(projectSlug ? { projectSlug } : {}) });
}

/** Builds the `secrets` capability from a plugin context. */
export function secrets(ctx: PluginContext): Secrets {
	return new CircleciSecrets(ctx.client, pluginTarget(ctx.options));
}

/** Builds the `ci` capability from a plugin context. */
export function ci(ctx: PluginContext): Ci {
	const { options } = ctx;
	return new CircleciCi(
		ctx.client,
		pluginTarget(options),
		options.baseUrl,
		options.pipelineDefinition ?? value(options, "CIRCLECI_PIPELINE_DEFINITION")
	);
}

/** Creates the CircleCI plugin: its `connection` probe, `whoami` and the `ci` and `secrets` capabilities. */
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
			secrets: () => secrets(ctx),
		},
	};
}

/** One-line hint printed by `holocron new token circleci` when no token is supplied or the supplied token is rejected. */
export const AUTH_HINT =
	"create a personal API token at https://app.circleci.com/settings/user/tokens, then run: holocron new token circleci <TOKEN>";

// ── Public re-exports ────────────────────────────────────────────────

export * from "./auth.js";
export { CircleciCi, workflowStatus } from "./capabilities/ci.js";
export { CircleciSecrets } from "./capabilities/secrets.js";
export { type CircleciClient, type CircleciClientOptions, createCircleciClient } from "./rest.js";
export { type CircleciTarget, type CircleciTargetOptions, projectSlug, requireSlug, resolveTarget } from "./target.js";
export { verifyToken } from "./verify-token.js";
