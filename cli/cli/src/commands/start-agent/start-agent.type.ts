import type { RunStartAgentInput, StartAgentPorts, StartAgentResult } from "./run-start-agent/run-start-agent.type.js";
import type { StartAgentContext } from "./start-agent-ports/start-agent-ports.type.js";

/** The collaborators of {@link startAgent}; the real ones are the defaults, tests pass fakes. */
export interface StartAgentIo {
	/** Builds the real ports from where the command ran. */
	createPorts?: (context: StartAgentContext) => StartAgentPorts;
	/** The launcher. Defaults to `runStartAgent`. */
	run?: (input: RunStartAgentInput) => Promise<StartAgentResult>;
}
