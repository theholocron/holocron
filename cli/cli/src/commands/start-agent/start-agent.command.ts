import type { Argv, CommandModule } from "yargs";

import type { GlobalArgs } from "../global-args/index.js";
import { startAgent } from "./start-agent.js";

export const startAgentCommand: CommandModule<GlobalArgs, GlobalArgs> = {
	command: "agent",
	describe:
		"Start an agent's program with the credentials of the `agent` Environment and nothing else: holocron start agent -- <command>",
	builder: (y: Argv<GlobalArgs>) => y,
	handler: async (argv) => startAgent(argv),
};
