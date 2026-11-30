import type { LoadedConfig } from "../../../config/index.js";
import type { EnvironmentEntry, PluginLoader, RuntimeContext } from "../../../plugin/index.js";

/** What reading the `agent` Environment needs from outside, so a test supplies fakes for all of it. */
export interface ReadAgentEntriesDeps {
	/** The process environment, the one place `OP_SERVICE_ACCOUNT_TOKEN` and `HOLOCRON_ENVIRONMENT` are set for the read. */
	env: Record<string, string | undefined>;
	/** `loadConfig()`: the config in the working directory. */
	loadConfig(dir: string): Promise<LoadedConfig>;
	/** Folds the loaded config into the running process (logger, telemetry), as the other commands do. */
	applyResolvedConfig(argv: { org?: string }, resolved: LoadedConfig["resolved"]): void;
	/** A plugin loader over the config. */
	makeLoader(resolved: LoadedConfig["resolved"], context: RuntimeContext): PluginLoader;
}

export interface ReadAgentEntriesInput {
	/** The Environment to read, `<org/repo> - agent`. */
	environment: string;
	/** The Service Account's token. Set for this one read, in this process only, and removed again. */
	token: string;
	/** The directory the command ran in. */
	cwd: string;
	/** `--org`, when given. */
	org?: string;
	/** The `--token` values, as the other commands pass them on to the plugins. */
	tokens: Pick<RuntimeContext, "cliToken" | "cliTokens">;
}

export type { EnvironmentEntry };
