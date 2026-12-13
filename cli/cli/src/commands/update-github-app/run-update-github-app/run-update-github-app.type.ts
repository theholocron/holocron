import type { CheckRow, CheckStatus } from "@theholocron/kyber/ui";
import type { Logger } from "@theholocron/observability/core";

import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../../plugin/index.js";
import type { InstallationApi } from "../../set-installations-suspended/index.js";

/** What `holocron update github-app` does to the installations of an App. */
export type GitHubAppAction = "suspend" | "resume";

/** What `runUpdateGitHubApp()` needs. */
export interface RunUpdateGitHubAppInput {
	/** The loaded config: `githubApps` and the `vault` provider. */
	loaded: LoadedConfig;
	/** The runtime context. */
	context: RuntimeContext;
	/** Suspend the installations, or resume them. */
	action: GitHubAppAction;
	/** Only the `githubApps` instance of this layer (`dev`, `preview`, `prod`). */
	layer?: string;
	/** Only the `githubApps` instance of this name. Named with `layer`, both must match. */
	app?: string;
	/** Suspend or resume without asking (required without a terminal). */
	yes?: boolean;
	/** Defaults to a loader over the config. */
	loader?: PluginLoader;
	/** The GitHub calls. Defaults to the GitHub client's. */
	api?: InstallationApi;
	/** Whether a person is at a terminal; defaults to `process.stdin.isTTY`. */
	interactive?: boolean;
	/** Asks a yes-or-no question; defaults to a prompt. */
	confirm?: (message: string) => Promise<boolean>;
	/** Where the rows go. Defaults to the console. */
	print?: (line: string) => void;
	/** Structured-logging sink. Defaults to the command-bound root. */
	logger?: Logger;
}

/** How a run ended. */
export interface UpdateGitHubAppReport {
	/** `fail` if any row failed, otherwise `ok`. */
	status: CheckStatus;
	rows: CheckRow[];
}
