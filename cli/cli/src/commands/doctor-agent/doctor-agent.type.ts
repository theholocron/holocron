import type { CheckRow, CheckStatus, CheckSummary } from "@theholocron/kyber/ui";
import type { Logger } from "@theholocron/observability/core";

import type { LoadedConfig } from "../../config/index.js";
import type { RuntimeContext } from "../../plugin/index.js";
import type { PluginToken } from "../auth/index.js";
import type { StartAgentPorts } from "../start-agent/run-start-agent/run-start-agent.type.js";

/**
 * What `doctor agent` does outside itself, so the checks are tested with fakes. The first five are the launcher's own
 * (`holocron start agent`): the same file system, the same read of an Environment with the Service Account's token.
 */
export interface DoctorAgentPorts extends Pick<
	StartAgentPorts,
	"env" | "home" | "fs" | "environmentName" | "readEntries"
> {
	/** Whether the 1Password CLI (`op`) is on this machine. */
	opInstalled(): boolean;
	/** Every token the configured plugins declare. */
	declaredTokens(): Promise<readonly PluginToken[]>;
}

export interface RunDoctorAgentInput {
	/** The loaded config: its providers say which plugins' tokens an agent may hold. */
	loaded: LoadedConfig;
	/** The runtime context: where the command ran, and the `--token` and `--org` values. */
	context: RuntimeContext;
	/** Replaces the real ports, for a test. */
	ports?: DoctorAgentPorts;
	/** Where the rows and the closing count go. Defaults to the console. */
	print?: (line: string) => void;
	/** Structured-logging sink. Defaults to the command-bound root. */
	logger?: Logger;
	/** The current time, for the token file's age. Defaults to the clock; tests pass a fixed one. */
	now?: () => Date;
}

export interface DoctorAgentReport {
	/** `fail` when the setup is unsafe or broken, `skip` when this machine has no agent set up, otherwise `ok`. */
	status: CheckStatus;
	rows: CheckRow[];
	summary: CheckSummary;
	/** Why the check could not run, when it could not. */
	reason?: string;
}
