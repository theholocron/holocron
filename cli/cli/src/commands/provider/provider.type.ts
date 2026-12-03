import type { LoadedConfig, ProviderOptions, ResolvedTuple } from "../../config/index.js";
import type { PluginLoader, ProviderRow, RuntimeContext } from "../../plugin/index.js";
import type { GlobalArgs } from "../global-args/index.js";

/** What a provider may offer next to its capabilities; `token` and `revoke` are its `mintToken` and `revokeToken`, which the CLI runs. */
export type ProviderActionName = "setup" | "doctor" | "whoami" | "token" | "revoke";

export interface RunProviderInput {
	/** The loaded config. */
	loaded: LoadedConfig;
	/** The runtime context; `dryRun` and the tokens (kept out of the output) come from here. */
	context: RuntimeContext;
	/** Which provider (omit to list the ones that offer `setup`, `doctor` or `whoami`). */
	provider?: string;
	/** `setup`, `doctor` or `whoami` (omit to list the provider's). */
	action?: string;
	/**
	 * The provider's options from `--with`. When given, the named provider is loaded with them whether or not the config
	 * names it, and over its config entry's options where it does (these win). Needs `provider`. Left out, the provider is
	 * one the config loaded.
	 */
	options?: ProviderOptions;
	/**
	 * The providers the workspace packages' configs name that the root config does not (`apps/sentinel` names `vercel`).
	 * A named provider the root does not load is looked for here, with the options the package gave it. Defaults to
	 * reading the packages' configs from `context.repoRoot`.
	 */
	workspaceProviders?: ResolvedTuple[];
	/** `token`: the layer that will hold the new token (`--env`). */
	env?: string;
	/** `token`: the name the vendor shows (`--name`). */
	name?: string;
	/** `token`: days until the token stops working (`--expires-in`). */
	expiresInDays?: number;
	/** `revoke`: the vendor's id for the token to delete (the third positional). */
	tokenId?: string;
	/** `--yes`: do not ask before `setup`, `token` or `revoke` changes things (required without a terminal). */
	yes?: boolean;
	/** Defaults to a loader over the config. */
	loader?: PluginLoader;
	/** Where the rows and the closing count go. Defaults to the console. */
	print?: (line: string) => void;
	/** Whether a person can answer a question. Defaults to whether stdin is a terminal. */
	interactive?: boolean;
	/** Asks a yes/no question. Defaults to an `@inquirer/prompts` confirm. */
	confirm?: (message: string) => Promise<boolean>;
}

export interface ProviderReport {
	/** `fail` if a row failed, `listed` for a listing, `cancelled` when the person said no, otherwise `ok`. */
	status: "ok" | "fail" | "listed" | "cancelled";
	rows: ProviderRow[];
}

/** The arguments of `holocron provider`. */
export interface ProviderArgs extends GlobalArgs {
	provider?: string;
	action?: string;
	yes: boolean;
	/** `revoke`: the vendor's id for the token to delete. */
	id?: string;
	/** `token`: `--env`, the layer that will hold the new token. */
	env?: string;
	/** `token`: `--name`, the name the vendor shows. */
	name?: string;
	/** `token`: `--expires-in`, days until the token stops working. */
	expiresIn?: number;
	/** `--with`: `key=value` pairs and option files, laid over each other in order. */
	with?: string[];
}
