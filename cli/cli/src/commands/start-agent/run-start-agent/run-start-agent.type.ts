import type { CheckRow } from "@theholocron/kyber/ui";

import type { TokenFileFs } from "../agent-token-file/agent-token-file.type.js";
import type { EnvironmentEntry } from "../read-agent-entries/read-agent-entries.type.js";

/** Everything `holocron start agent` does outside itself, so the order and the stops are tested with fakes. */
export interface StartAgentPorts {
	/** This machine's environment. */
	env: Record<string, string | undefined>;
	/** The user's home directory. */
	home: string;
	/** The token file's file system. */
	fs: TokenFileFs;
	/** The Environment the agent reads, `<org/repo> - agent`. Throws a `ConfigError` when the repository has no usable remote. */
	environmentName(): Promise<string>;
	/** Reads that Environment with the Service Account's token. Throws when it cannot. */
	readEntries(environment: string, token: string): Promise<EnvironmentEntry[]>;
	/** Starts the program in the foreground with exactly this environment, and gives its exit code. Rejects when it cannot start. */
	spawn(command: string, args: readonly string[], env: Record<string, string>): Promise<number>;
}

export interface RunStartAgentInput {
	/** The program and its arguments, as given after `--`. */
	command: readonly string[];
	ports: StartAgentPorts;
	/** Check and report, start nothing. */
	dryRun?: boolean;
	/** Where the rows go. Defaults to the console. */
	print?: (line: string) => void;
}

export interface StartAgentResult {
	/** `ok` when the agent was started (or, on a dry run, could be), `fail` when a check stopped it. */
	status: "ok" | "fail";
	/** The agent's exit code, or 1 when it did not start. */
	exitCode: number;
	rows: CheckRow[];
}
