import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../../plugin/index.js";

export interface ReadTemplatesTokenInput {
	/** The working directory (the repository root). */
	cwd: string;
	loaded: LoadedConfig;
	/** The `--token` values already parsed; a token given there is never replaced. */
	tokens: Pick<RuntimeContext, "cliToken" | "cliTokens">;
	/** The process environment. */
	env: Record<string, string | undefined>;
	/** Whether this is a CI run (its workflow maps the secret itself). */
	ci: boolean;
	/** The Environment's id for a layer word, `<org/repo> - ci`. */
	resolveEnvironment(layer: "ci"): Promise<string>;
	/** A plugin loader over the config, replaceable in a test. */
	makeLoader(): PluginLoader;
}

/** What the read found: the token, or why nothing was read (never a failure of the command). */
export interface ReadTemplatesTokenResult {
	token?: string;
	note?: string;
}
