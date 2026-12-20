/**
 * `PluginLoader` — loads provider plugins per the resolved config and
 * builds a typed capability registry the runtime can query.
 *
 * The generic machinery (walking the providers, dynamic-importing a package, calling `createPlugin(options)`,
 * the single / many registry, capability config packages, resolving from the working directory first) is
 * `createPluginSystem` from `@theholocron/kyber/plugins`. This file binds it to Holocron: the
 * `@theholocron/holocron-plugin-<provider>` prefix, where the config lists the providers, the options a plugin is
 * handed (project defaults, the runtime context, the per-plugin token) and the credentials step that runs first.
 *
 * Loader keeps NO knowledge of vendor tokens. Each plugin reads its
 * own env vars (`HOLOCRON_ADMIN_TOKEN`, `HOLOCRON_VERCEL_TOKEN`, etc.)
 * inside its `createPlugin`. That keeps the loader vendor-agnostic
 * and the auth story per-plugin explicit.
 *
 * `importer` is injectable so tests don't need real network or
 * sibling packages installed.
 */

import { createPluginSystem, LoaderError } from "@theholocron/kyber/plugins";
import {
	deferCredentials,
	DOTENV_FILE,
	hasCredentials,
	readDotenvFile,
	setCredentials,
} from "@theholocron/kyber/secrets";

import {
	credentialsEnvironment,
	type ProviderOptions,
	type ResolvedHolocronConfig,
	type ResolvedTuple,
} from "../../config/config/index.js";
import {
	derivesEnvironment,
	resolveEnvironments,
	tryEnvironments,
	tryEnvironmentsSync,
} from "../../credentials-environments/index.js";
import { type CapabilityKey, CARDINALITY, type CardinalityFor, type Credentials } from "../capabilities/index.js";
import type { MintToken } from "../mint-token/index.js";
import { hintingImporter } from "../missing-plugin-hint/index.js";
import type { PluginProbes } from "../probes/probe/index.js";
import type { ProviderActions } from "../provider-actions/index.js";
import type { RevokeToken } from "../revoke-token/index.js";
import type { ReadTokenId } from "../token-id/index.js";
import type { ReadUsage } from "../usage/index.js";
import { WorkspaceContextError } from "../workspace/index.js";
import type {
	HolocronCapabilities,
	PluginExtras,
	PluginImporter,
	PluginLoaderOptions,
	RuntimeContext,
} from "./loader.type.js";

export { LoaderError };

/** The prefix of the key a deferred read of a `credentials` provider is kept under. */
const LAZY = "lazy:";

const system = createPluginSystem<
	HolocronCapabilities,
	ResolvedHolocronConfig,
	RuntimeContext,
	PluginExtras,
	PluginLoaderOptions
>({
	packagePrefix: "@theholocron/holocron-plugin-",
	communityPrefix: "holocron-plugin-",
	configFile: "holocron.config.json",
	providers: (config) => config.providers,
	pluginOptions: ({ config, context, tuple }) => {
		// Resolve the effective token for this specific plugin.
		// cliTokens[provider] wins over the bare cliToken fallback.
		const effectiveToken = context.cliTokens?.[tuple.provider] ?? context.cliToken;
		// Precedence (later wins): project-level defaults from config → runtime context (CLI flags: --repo, --token) →
		// per-plugin resolved token → tuple options (per-plugin overrides in config). cliTokens is explicitly cleared so
		// the map never reaches plugins. See `docs/wiki/specifications/tech-setup-and-config.spec.md` §Design.
		return {
			...(config.repo?.name ? { repo: config.repo.name } : {}),
			// What `holocron sync` writes to `codecov.yml` depends on it, so a coverage provider's repo check needs it too.
			...(config.repoValidation?.docsCoverage ? { docsCoverage: config.repoValidation.docsCoverage } : {}),
			// The `issue-types` backfill of the GitHub plugin maps titles and folders to areas through the same map.
			...(config.repo?.labels ? { areaLabels: config.repo.labels } : {}),
			// The organization's issue Types (#2512): the issues plugins map a kind to a Type name or a Linear label with them.
			...(config.issueTypes ? { issueTypes: config.issueTypes } : {}),
			...context,
			...(effectiveToken !== undefined ? { cliToken: effectiveToken } : {}),
			cliTokens: undefined,
			...tuple.options,
		};
	},
	preload: {
		keys: ["credentials"],
		// The repo's `.env` and then the `credentials` providers go first: what they return is where the other plugins
		// find their tokens, and the file is listed first so it wins over a provider.
		async run(api, { config, context, options }) {
			// `<repoRoot>/.env` is optional and needs no config; read into the credential store once per process.
			const source = `${DOTENV_FILE}:${context.repoRoot}`;
			if (!hasCredentials(source)) {
				const variables = readDotenvFile(context.repoRoot);
				if (variables) setCredentials(source, variables);
			}

			// Each `credentials` provider's environment is read into the store once per process, and (when the provider has
			// `readSync`) only when a token lookup first needs it: a second loader finds the source already there or waiting
			// and does not ask again, so a provider that prompts (Touch ID) prompts once. A provider that fails to load or
			// to read is recorded and skipped.
			const entry = config.providers.credentials;
			if (!entry || entry.cardinality !== "many") return;
			const impls: Credentials[] = [];
			for (const tuple of entry.tuples) {
				try {
					const explicit = credentialsEnvironment(tuple, config);
					if (explicit === undefined && !derivesEnvironment(tuple.provider)) {
						throw new LoaderError(
							`the ${tuple.provider} credentials provider has no \`environment\` option and \`credentials.environment\` is not set`
						);
					}
					const impl = (await api.loadOne("credentials", tuple)) as Credentials;
					impls.push(impl);
					// `readCredentials: false` loads the providers without asking them for a single value (`doctor secrets`).
					if (options?.readCredentials === false) continue;
					// An explicit name is the one Environment; otherwise the layer's names, local over dev on a machine (#2063).
					const candidates = await resolveEnvironments(tuple.provider, explicit, {
						repoRoot: context.repoRoot,
						...(options?.env ? { env: options.env } : {}),
						...(options?.gitExec ? { gitExec: options.gitExec } : {}),
					});
					const missingError = (missing: string[]): LoaderError =>
						new LoaderError(
							`${tuple.provider} has no Environment named ${missing.map((n) => `"${n}"`).join(", ")}`
						);
					if (impl.readSync) {
						// Lazy: the Environment is read on the first token lookup nothing else answers (the flag, the process
						// environment and `.env` come first), so a command that needs no token never asks for a secret. The
						// read is synchronous because the resolvers are; a failure is recorded as a load failure, then skipped.
						const read = impl.readSync.bind(impl);
						deferCredentials(`${LAZY}${tuple.provider}:${candidates.map((c) => c.name).join("|")}`, () => {
							try {
								const { missing } = tryEnvironmentsSync(candidates, (name) => {
									setCredentials(`${tuple.provider}:${name}`, read(name));
								});
								if (missing.length > 0) throw missingError(missing);
							} catch (err) {
								api.fail("credentials", tuple, err);
							}
						});
						continue;
					}
					const { missing } = await tryEnvironments(candidates, async (name) => {
						const sourceName = `${tuple.provider}:${name}`;
						if (!hasCredentials(sourceName)) setCredentials(sourceName, await impl.read(name));
					});
					if (missing.length > 0) throw missingError(missing);
				} catch (err) {
					api.fail("credentials", tuple, err);
				}
			}
			if (impls.length > 0) api.register("credentials", impls);
		},
	},
});

/** The Holocron plugin loader: `new PluginLoader(config, context, importer?, options?)`, then `load()`, `get(key)`. */
export class PluginLoader extends system.PluginLoader {
	private readonly extraProviders: readonly ResolvedTuple[];
	private readonly runtime: RuntimeContext;

	constructor(
		config: ResolvedHolocronConfig,
		context: RuntimeContext,
		importer?: PluginImporter,
		options?: PluginLoaderOptions
	) {
		super(config, context, hintingImporter(importer), options);
		this.extraProviders = options?.extraProviders ?? [];
		this.runtime = context;
	}

	/**
	 * Loads the configured providers, then each of `options.extraProviders` by name with no capability slot, so a plugin
	 * a workspace app configures (`vercel`, for Sentinel) is found for its probes and tokens although this config does not
	 * name it. A provider that fails to load is left out, as one that is not installed is: `probes()` does not list it.
	 */
	override async load(): Promise<void> {
		await super.load();
		for (const tuple of this.extraProviders) {
			await this.loadProvider(tuple).catch(() => undefined);
		}
	}

	/** The probes each loaded provider offers, by provider name. Empty for a provider that offers none. */
	probes(): ReadonlyMap<string, PluginProbes> {
		const found = new Map<string, PluginProbes>();
		for (const [provider, plugin] of this.plugins()) {
			if (plugin.probes && Object.keys(plugin.probes).length > 0) found.set(provider, plugin.probes);
		}
		return found;
	}

	/** The `setup` and `doctor` each loaded provider offers, by provider name. A provider with neither is left out. */
	providerActions(): ReadonlyMap<string, ProviderActions> {
		const found = new Map<string, ProviderActions>();
		for (const [provider, plugin] of this.plugins()) {
			const actions = actionsOf(plugin);
			if (actions.setup || actions.doctor || actions.whoami) found.set(provider, actions);
		}
		return found;
	}

	/** The `mintToken` each loaded provider offers, by provider name. A provider that cannot make a token is left out. */
	mintTokens(): ReadonlyMap<string, MintToken> {
		const found = new Map<string, MintToken>();
		for (const [provider, plugin] of this.plugins()) {
			if (plugin.mintToken) found.set(provider, plugin.mintToken);
		}
		return found;
	}

	/** The `revokeToken` each loaded provider offers, by provider name. A provider that cannot delete a token is left out. */
	revokeTokens(): ReadonlyMap<string, RevokeToken> {
		const found = new Map<string, RevokeToken>();
		for (const [provider, plugin] of this.plugins()) {
			if (plugin.revokeToken) found.set(provider, plugin.revokeToken);
		}
		return found;
	}

	/** The `readTokenId` each loaded provider offers, by provider name. A provider that cannot say its token's id is left out. */
	tokenIdReaders(): ReadonlyMap<string, ReadTokenId> {
		const found = new Map<string, ReadTokenId>();
		for (const [provider, plugin] of this.plugins()) {
			if (plugin.readTokenId) found.set(provider, plugin.readTokenId);
		}
		return found;
	}

	/** The `usage` each loaded provider offers, by provider name. A provider that cannot say what it costs is left out. */
	usageReaders(): ReadonlyMap<string, ReadUsage> {
		const found = new Map<string, ReadUsage>();
		for (const [provider, plugin] of this.plugins()) {
			if (plugin.usage) found.set(provider, plugin.usage);
		}
		return found;
	}

	/**
	 * Loads one provider by name with the given options, whether or not `holocron.config` names it under a capability,
	 * and returns its `revokeToken` (`undefined` when it cannot delete one), leaving the capability registry alone.
	 * Throws {@link WorkspaceContextError} when the provider's package cannot be imported here.
	 */
	async loadRevokeToken(provider: string, options: ProviderOptions): Promise<RevokeToken | undefined> {
		const packageName = system.resolvePackage(provider);
		try {
			return (await this.loadProvider({ provider, packageName, options })).revokeToken;
		} catch (err) {
			if (err instanceof LoaderError && err.message.startsWith("failed to import")) {
				throw new WorkspaceContextError("provider", [packageName]);
			}
			throw err;
		}
	}

	/**
	 * Loads one provider by name with the given options, whether or not `holocron.config` names it under a capability,
	 * and returns its `mintToken` (`undefined` when it cannot make one), leaving the capability registry alone. Throws
	 * {@link WorkspaceContextError} when the provider's package cannot be imported here.
	 */
	async loadMintToken(provider: string, options: ProviderOptions): Promise<MintToken | undefined> {
		const packageName = system.resolvePackage(provider);
		try {
			return (await this.loadProvider({ provider, packageName, options })).mintToken;
		} catch (err) {
			if (err instanceof LoaderError && err.message.startsWith("failed to import")) {
				throw new WorkspaceContextError("provider", [packageName]);
			}
			throw err;
		}
	}

	/**
	 * Loads one provider by name with the given options, whether or not `holocron.config` names it under a capability,
	 * and returns its `setup` and `doctor` (either may be missing). It reads the provider's token the way a configured
	 * one does (`--token`, the environment, `.env`, the `credentials` providers, the keyring) and leaves the capability
	 * registry alone. Throws {@link WorkspaceContextError} when the provider's package cannot be imported here; any
	 * other failure of the plugin's `createPlugin` is thrown as it is.
	 */
	async loadProviderActions(provider: string, options: ProviderOptions): Promise<ProviderActions> {
		const packageName = system.resolvePackage(provider);
		try {
			return actionsOf(await this.loadProvider({ provider, packageName, options }));
		} catch (err) {
			if (err instanceof LoaderError && err.message.startsWith("failed to import")) {
				throw new WorkspaceContextError("provider", [packageName]);
			}
			throw err;
		}
	}

	/**
	 * Loads one provider by name with the given options, whether or not `holocron.config` names it under `key`, and
	 * returns what it makes for that capability, leaving the capability registry alone (a relay source names the plugin
	 * that makes its webhook). The token is read when the capability is first used, not here. Throws
	 *
	 * The only `--token` it gets is the one addressed to it (`--token <provider>=<value>`). A bare `--token` is meant
	 * for the configured provider of the command, often GitHub, and must not be sent to a second vendor (#3204).
	 *
	 * {@link WorkspaceContextError} when the provider's package cannot be imported here, a {@link LoaderError} when it
	 * does not implement `key`, and what `createPlugin` throws as it is.
	 */
	async loadNamedCapability(provider: string, options: ProviderOptions, key: CapabilityKey): Promise<unknown> {
		const packageName = system.resolvePackage(provider);
		try {
			// Set even when there is none, so it replaces the bare token the run's context carries.
			const named = { cliToken: this.runtime.cliTokens?.[provider], ...options };
			const plugin = await this.loadProvider({ provider, packageName, options: named });
			const factory = plugin.capabilities[key];
			if (typeof factory !== "function") {
				throw new LoaderError(`\`${packageName}\` does not implement the \`${key}\` capability`);
			}
			return factory();
		} catch (err) {
			if (err instanceof LoaderError && err.message.startsWith("failed to import")) {
				throw new WorkspaceContextError("provider", [packageName]);
			}
			throw err;
		}
	}
}

/** The `setup`, `doctor` and `whoami` a created plugin carries. */
function actionsOf(plugin: PluginExtras): ProviderActions {
	return {
		...(plugin.setup ? { setup: plugin.setup } : {}),
		...(plugin.doctor ? { doctor: plugin.doctor } : {}),
		...(plugin.whoami ? { whoami: plugin.whoami } : {}),
	};
}

/** Convenience re-export so callers can compute counts without importing CARDINALITY directly. */
export function cardinalityOf<K extends CapabilityKey>(key: K): CardinalityFor<K> {
	return CARDINALITY[key];
}
