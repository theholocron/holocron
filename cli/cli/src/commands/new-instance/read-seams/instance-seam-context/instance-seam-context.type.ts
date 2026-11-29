import type { GitExec } from "@theholocron/git-utils";
import type { CheckRow } from "@theholocron/kyber/ui";

import type { LoadedConfig, ResolvedHolocronConfig } from "../../../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../../../plugin/index.js";
import type { PluginToken } from "../../../auth/index.js";
import type { AppLookup } from "../../../resolve-app/index.js";
import type { InstanceAppRowsInput } from "../../instance-app-rows/instance-app-rows.type.js";
import type { InstanceSecretsRowInput } from "../../instance-secrets-row/instance-secrets-row.type.js";

/** What every seam of `holocron new instance` needs to know about the run. Names, paths and flags: never a value. */
export interface InstanceSeamContext {
	/** The directory the command ran in (the repository root or an app's folder); apps are found from it. */
	cwd: string;
	/** `--dry-run`. */
	dryRun: boolean;
	/** What `tokenContext(argv.token)` returned: the bare token and the per-provider ones. */
	tokens: { cliToken?: string; cliTokens?: Record<string, string> };
	/** `--org`, when given. */
	org?: string;
	/** Where the lines go. */
	print: (line: string) => void;
}

/**
 * Everything the read seams do that touches the file system, the vault, a plugin or the network, so a test supplies
 * fakes for all of it. `createReadPorts()` is the real set.
 */
export interface ReadSeamPorts {
	/** `resolveApp()`: the app by name, found from a folder. */
	resolveApp(name: string, cwd: string): Promise<AppLookup>;
	/** `loadConfig()`: the config in a folder, resolved. */
	loadConfig(dir: string): Promise<LoadedConfig>;
	/** Folds a loaded config into the running process (the logger and telemetry), as `sync <app>` does. */
	applyResolvedConfig(argv: { org?: string }, resolved: ResolvedHolocronConfig): void;
	/** `resolveEnvironmentId()`: the vault Environment of a layer in the repository at `repoRoot`. */
	resolveEnvironment(layer: string, repoRoot: string, gitExec?: GitExec): Promise<string>;
	/** A plugin loader over a config; the seams call its `load()` themselves. */
	makeLoader(resolved: ResolvedHolocronConfig, context: RuntimeContext): PluginLoader;
	/** The tokens a provider's plugin declares, resolved from the folder of a loaded config. */
	providerTokens(loaded: LoadedConfig): (provider: string) => Promise<readonly PluginToken[]>;
	/** The first read-back: the webhook answers 405. */
	webhookRow(input: { domain: string }): Promise<CheckRow>;
	/** The second read-back: `doctor github-app` for the instance's App. */
	instanceAppRows(input: InstanceAppRowsInput): Promise<CheckRow[]>;
	/** The third read-back: what `doctor secrets` says the deployment would receive. */
	instanceSecretsRow(input: InstanceSecretsRowInput): Promise<CheckRow>;
}

/** The app's config and the repository root's, each with the runtime context and the loader the seams read through. */
export interface InstanceSession {
	/** The app's folder name. */
	app: string;
	/** The app's own config: `deployment`, `repo.secrets.deploy` and the vault. */
	appLoaded: LoadedConfig;
	appContext: RuntimeContext;
	appLoader: PluginLoader;
	/** The repository root's config: `githubApps` and the plugins that name the tokens. */
	rootLoaded: LoadedConfig;
	rootContext: RuntimeContext;
	rootLoader: PluginLoader;
}
