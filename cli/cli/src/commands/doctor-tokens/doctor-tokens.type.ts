import type { GitExec } from "@theholocron/git-utils";
import type { CheckRow, CheckStatus, CheckSummary } from "@theholocron/kyber/ui";
import type { Logger } from "@theholocron/observability/core";

import type { LoadedConfig, ResolvedTuple } from "../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../plugin/index.js";
import type { PluginToken } from "../auth/index.js";

export interface RunDoctorTokensInput {
	/** The loaded config: its providers say which plugins to ask for tokens, its repo says which Environments. */
	loaded: LoadedConfig;
	/** The runtime context. */
	context: RuntimeContext;
	/** Defaults to a loader over the config. */
	loader?: PluginLoader;
	/** Builds the loader again for a context with another token in it. Defaults to a loader over the config. */
	makeLoader?: (context: RuntimeContext) => PluginLoader;
	/** The tokens a provider's plugin lists; the real one imports the plugin package. */
	providerTokens?: (provider: string) => Promise<readonly PluginToken[]>;
	/**
	 * The providers a workspace app's config names that `loaded` does not, loaded by name for their tokens and probes.
	 * Defaults to what `workspaceProviders()` reads from the workspace's package configs.
	 */
	workspaceProviders?: readonly ResolvedTuple[];
	/** Reads the remote a layer word is resolved from; tests inject one. */
	gitExec?: GitExec;
	/** `--check-write`: hands each probe `--check-write`, so a permission with a safe no-op write is tried with it. Default off: nothing is written. */
	checkWrite?: boolean;
	/** Where the rows and the closing count go. Defaults to the console. */
	print?: (line: string) => void;
	/** Structured-logging sink. Defaults to the command-bound root. */
	logger?: Logger;
}

export interface DoctorTokensReport {
	/** `fail` if any row failed, `skip` if no row passed, otherwise `ok`. */
	status: CheckStatus;
	rows: CheckRow[];
	summary: CheckSummary;
	/** Why nothing was checked, when that is the case. */
	reason?: string;
}
