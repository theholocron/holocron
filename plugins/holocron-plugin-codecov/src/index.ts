/**
 * `@theholocron/holocron-plugin-codecov` — entrypoint.
 *
 * Implements the `coverage` capability against Codecov's REST API (`checkToken`), and exports the token declaration and
 * the `token` probe. See the README for auth, config and what a Codecov token can be checked for.
 */

import type { Coverage, CoverageExpectations } from "@theholocron/cli";
import { connectionProbe, coverageExpectations } from "@theholocron/cli";

import { resolveApiToken, resolveToken, type ResolveTokenInput } from "./auth.js";
import { CodecovCoverage } from "./capabilities/coverage.js";
import { repoProbe } from "./probes/repo/repo.js";
import { tokenProbe } from "./probes/token/token.js";
import { type CodecovClient, createCodecovClient } from "./rest.js";
import { type CodecovTargetOptions, describeTarget, resolveTarget } from "./target.js";
import { codecovWhoami } from "./whoami.js";

/** Options for the Codecov plugin: token resolution, the repository and test overrides. */
export interface CodecovPluginOptions extends ResolveTokenInput, CodecovTargetOptions {
	/** Override base URL for tests. */
	baseUrl?: string;
	/** Override `fetch` for tests. */
	fetch?: typeof fetch;
	/** The workspace root, which the CLI passes to every plugin: where the repo check reads the flags and components from. */
	repoRoot?: string;
	/** `repoValidation.docsCoverage` of the config, which the CLI passes: `warn` or `required` adds the `documentation` flag. */
	docsCoverage?: "off" | "warn" | "required";
	/**
	 * The value of `comment.require_changes` in the `codecov.yml` that `holocron setup` and `sync` write. Left out, a new file
	 * says `false` (Codecov comments on every pull request, as in this repository) and a file that is there keeps its value;
	 * set, the file says it (`true`: a comment only when coverage changes).
	 */
	commentRequireChanges?: boolean;
	/**
	 * The commit statuses a pull request must see succeed before it merges, by name (`["codecov/patch"]`). Left out, they are
	 * derived from the repository's `codecov.yml` (the `project` and `patch` statuses it declares; `codecov/project` and
	 * `codecov/patch` when it declares none). Set, exactly these gate and the rest are listed as not required: for a repo
	 * whose file looks right but whose service does not post a status (#3331), so it is never made to wait on one.
	 */
	requiredStatuses?: string[];
	/** Override the flags and components the repo check expects (tests); default: what `holocron sync` writes. */
	expected?: () => CoverageExpectations;
}

/** What the plugin's capability and probes share: the options and lazily built clients. */
export interface PluginContext {
	/** The options the plugin was created with. */
	options: CodecovPluginOptions;
	/** Builds the client on first call and reuses it; the token is resolved then, not at plugin load. */
	client: () => CodecovClient;
	/**
	 * Builds a client with the Codecov API token (`HOLOCRON_CODECOV_API_TOKEN`) that the repo check needs, and throws an
	 * `AuthError` when there is none. It never uses `--token` (that is the upload token) or the upload token.
	 */
	apiClient: () => CodecovClient;
}

/** Creates the shared context for the given options; no token is resolved until `client()` or `apiClient()` is first called. */
export function createContext(options: CodecovPluginOptions = {}): PluginContext {
	let client: CodecovClient | undefined;
	let apiClient: CodecovClient | undefined;
	return {
		apiClient: () =>
			(apiClient ??= createCodecovClient({
				token: resolveApiToken({
					...(options.env ? { env: options.env } : {}),
					...(options.keyring ? { keyring: options.keyring } : {}),
				}),
				baseUrl: options.baseUrl,
				fetch: options.fetch,
			})),
		options,
		client: () =>
			(client ??= createCodecovClient({
				token: resolveToken(options),
				baseUrl: options.baseUrl,
				fetch: options.fetch,
			})),
	};
}

/** Builds the `coverage` capability from a plugin context; `apiToken` replaces the resolved API token for this one capability. */
export function coverageWithApiToken(ctx: PluginContext, apiToken: string): Coverage {
	return new CodecovCoverage(
		ctx.client,
		resolveTarget(ctx.options),
		() => createCodecovClient({ token: apiToken, baseUrl: ctx.options.baseUrl, fetch: ctx.options.fetch }),
		undefined,
		ctx.options.commentRequireChanges,
		ctx.options.requiredStatuses
	);
}

/** Builds the `coverage` capability from a plugin context. */
export function coverage(ctx: PluginContext): Coverage {
	return new CodecovCoverage(
		ctx.client,
		resolveTarget(ctx.options),
		ctx.apiClient,
		undefined,
		ctx.options.commentRequireChanges,
		ctx.options.requiredStatuses
	);
}

/** Creates the Codecov plugin: its `connection`, `repo` and `token` probes and the `coverage` capability. */
export function createPlugin(options: CodecovPluginOptions = {}) {
	const ctx = createContext(options);
	const target = resolveTarget(options);
	return {
		name: "@theholocron/holocron-plugin-codecov",
		probes: {
			// The upload token the workflows use is not one the REST API takes, so this only checks that there is one to use.
			connection: connectionProbe({
				provider: "Codecov",
				token: () => resolveToken(options),
				verify: async () => ({
					ok: true,
					subject: "a token is set (see `probe codecov token` for what can be checked)",
				}),
			}),
			repo: repoProbe({
				coverage: (apiToken) => (apiToken ? coverageWithApiToken(ctx, apiToken) : coverage(ctx)),
				apiTokenName: resolveApiToken.token.envName,
				cliToken: options.cliToken,
				expected: () =>
					options.expected
						? options.expected()
						: coverageExpectations(options.repoRoot ?? process.cwd(), options.docsCoverage ?? "off"),
				repo: target ? describeTarget(target) : undefined,
			}),
			token: tokenProbe({
				token: () => resolveToken(options),
				coverage: (apiToken) => (apiToken ? coverageWithApiToken(ctx, apiToken) : coverage(ctx)),
				uploadTokenName: resolveToken.token.envName,
				apiTokenName: resolveApiToken.token.envName,
				cliToken: options.cliToken,
				repo: target ? describeTarget(target) : undefined,
			}),
		},
		whoami: codecovWhoami(options),
		capabilities: {
			coverage: () => coverage(ctx),
		},
	};
}

// ── Public re-exports ────────────────────────────────────────────────

export * from "./auth.js";
export { CodecovCoverage } from "./capabilities/coverage.js";
export { type CodecovClient, type CodecovClientOptions, createCodecovClient } from "./rest.js";
export { type CodecovTarget, type CodecovTargetOptions, resolveTarget } from "./target.js";
