import type { CommandModule } from "yargs";

import type { GlobalArgs } from "../global-args/index.js";
import { createNewInstanceDeps } from "./create-new-instance-deps/create-new-instance-deps.js";
import { type NewInstanceArgs, newInstanceArgs } from "./new-instance.args.js";
import { newInstance } from "./new-instance.js";

export const newInstanceCommand: CommandModule<GlobalArgs, NewInstanceArgs> = {
	command: "instance [app]",
	describe:
		"Make a whole app instance (project, domain, secrets, GitHub App, deploy), and name only the tokens a person creates",
	builder: newInstanceArgs,
	handler: async (argv) => newInstance(argv, { createDeps: createNewInstanceDeps }),
};
