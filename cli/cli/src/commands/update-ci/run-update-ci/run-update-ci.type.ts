import type { CheckRow, CheckStatus } from "@theholocron/kyber/ui";
import type { Logger } from "@theholocron/observability/core";

import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../../plugin/index.js";

/** What `holocron update ci` needs to run. */
export interface RunUpdateCiInput {
	/** The loaded config: `on` needs `ci.circleci.mode: "side-by-side"`. */
	loaded: LoadedConfig;
	/** The runtime context (`--dry-run`, tokens, the working directory). */
	context: RuntimeContext;
	/** The `ci` provider whose shadow switch this is (`--provider`), loaded by this name. */
	provider: string;
	/** Turn the shadow runs on or off (`--shadow`). */
	shadow?: "on" | "off";
	/** Only read the switch (`--status`). */
	status?: boolean;
	/** Change it without asking; required without a terminal, unless `--dry-run` or `--status`. */
	yes?: boolean;
	/** Defaults to a loader over the config. */
	loader?: PluginLoader;
	/** Where the rows and the request go. Defaults to the console. */
	print?: (line: string) => void;
	/** Structured-logging sink. */
	logger?: Logger;
	/** Whether a terminal is there to ask; defaults to `process.stdin.isTTY`. */
	interactive?: boolean;
	/** Asks the one question; defaults to the terminal prompt. */
	confirm?: (message: string) => Promise<boolean>;
}

/** How an `update ci` run ended. */
export interface UpdateCiReport {
	/** `fail` when the flags, the config, the provider, the token or the call was wrong; otherwise `ok`. */
	status: CheckStatus;
	/** One row per step. */
	rows: CheckRow[];
}
