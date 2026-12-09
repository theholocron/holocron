import type { CheckRow, CheckStatus } from "@theholocron/kyber/ui";
import type { Logger } from "@theholocron/observability/core";

import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../../plugin/index.js";

/** What `holocron cutover circleci` needs to run. */
export interface RunCutoverCircleciInput {
	/** The loaded config: `ci.circleci`, `repo` and `org`. */
	loaded: LoadedConfig;
	/** The runtime context (`--dry-run`, tokens, the working directory). */
	context: RuntimeContext;
	/** The branch to run on; default: the checked-out branch. */
	branch?: string;
	/** Only read the latest workflows; start nothing. */
	status?: boolean;
	/** Start without asking; required without a terminal, unless `--dry-run` or `--status`. */
	yes?: boolean;
	/** Defaults to a loader over the config. */
	loader?: PluginLoader;
	/** Where the rows and the request go. Defaults to the console. */
	print?: (line: string) => void;
	/** Structured-logging sink. */
	logger?: Logger;
	/** The checked-out branch, when `branch` is not given. Defaults to `git branch --show-current` in the repo. */
	currentBranch?: (cwd: string) => string | undefined;
	/** Whether a terminal is there to ask; defaults to `process.stdin.isTTY`. */
	interactive?: boolean;
	/** Asks the one question; defaults to the terminal prompt. */
	confirm?: (message: string) => Promise<boolean>;
}

/** How a `cutover circleci` run ended. */
export interface CutoverCircleciReport {
	/** `fail` when the config, the token, the branch or the call was wrong; otherwise `ok`. */
	status: CheckStatus;
	/** One row per step. */
	rows: CheckRow[];
}
