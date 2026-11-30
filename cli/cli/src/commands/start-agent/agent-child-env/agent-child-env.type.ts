/** One entry of the `agent` Environment, as it is read: its name and value, never printed or logged. */
export interface AgentEntry {
	name: string;
	value: string;
}

/** A name of the Environment that the agent's process is not given, and why. Names only. */
export interface SkippedEntry {
	name: string;
	reason: string;
}

/** What the agent's process is started with. */
export interface AgentChildEnv {
	/** The whole environment of the child: this machine's, less every `OP_*` name, plus the Environment's variables. */
	env: Record<string, string>;
	/** The names of the Environment's variables the child is given, in the Environment's order. */
	given: string[];
	/** The names it is not given, with the reason. */
	skipped: SkippedEntry[];
}
