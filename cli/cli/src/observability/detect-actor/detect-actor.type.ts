/** Who ran a command: an `agent` (with its name when known) or a `human`. */
export interface CommandActor {
	/** `agent` when the launcher or a known agent's variable says so, else `human`. */
	actor: "agent" | "human";
	/** The agent's name (`claude`, `codex`, `gemini`, or `unknown` when only the launcher says it is an agent). Only set for an agent. */
	agent?: string;
}
