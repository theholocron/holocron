import type { Argv, CommandModule } from "yargs";

import { cutoverCircleciCommand } from "../cutover-circleci/index.js";
import { type GlobalArgs } from "../global-args/index.js";
import { groupMenu } from "../group-menu/index.js";

export const cutoverCommand: CommandModule<GlobalArgs, GlobalArgs> = {
	command: "cutover",
	describe: "Switch a repo's checks over to a fallback CI provider while GitHub Actions is down",
	builder: (y: Argv<GlobalArgs>) => y.command(cutoverCircleciCommand as never).command(groupMenu("cutover") as never),
	handler: () => {},
};
