import type { CheckRow, CheckStatus, CheckSummary } from "@theholocron/kyber/ui";
import type { Logger } from "@theholocron/observability/core";

import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../../plugin/index.js";

export interface RunSyncFlagsInput {
	/** The loaded config: `providers.flags` and each app's `flags`. */
	loaded: LoadedConfig;
	/** The runtime context; `dryRun` makes it print what it would do and call no method that writes. */
	context: RuntimeContext;
	/** Defaults to a loader over the config. */
	loader?: PluginLoader;
	/** Where the rows go. Defaults to the console. */
	print?: (line: string) => void;
	/** Structured-logging sink. Defaults to the command-bound root. */
	logger?: Logger;
}

export interface SyncFlagsReport {
	/** `fail` if any row failed, `skip` if none passed, otherwise `ok`. */
	status: CheckStatus;
	rows: CheckRow[];
	summary: CheckSummary;
}
