import type { PluginLoader, RuntimeContext } from "../../../plugin/index.js";

export interface ReadTemplatesTokenInput {
	/** The `--token` values already parsed; a token given there is never replaced. */
	tokens: Pick<RuntimeContext, "cliToken" | "cliTokens">;
	/** The process environment. */
	env: Record<string, string | undefined>;
	/** Whether this is a CI run (its workflow maps the secret itself). */
	ci: boolean;
	/** A plugin loader over the config, whose `load()` fills the credentials of this machine's layers. */
	makeLoader(): PluginLoader;
}

/** What the read found: the token, or why none was found (never a failure of the command). */
export interface ReadTemplatesTokenResult {
	token?: string;
	note?: string;
}
