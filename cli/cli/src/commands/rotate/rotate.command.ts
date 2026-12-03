import type { Argv, CommandModule } from "yargs";

import { type GlobalArgs } from "../global-args/index.js";
import { groupMenu } from "../group-menu/index.js";
import { rotateTokensCommand } from "../rotate-tokens/index.js";

export const rotateCommand: CommandModule<GlobalArgs, GlobalArgs> = {
	command: "rotate",
	describe: "Replace what is due: the tokens `doctor tokens` reports as past their rotation",
	builder: (y: Argv<GlobalArgs>) => y.command(rotateTokensCommand as never).command(groupMenu("rotate") as never),
	handler: () => {},
};
