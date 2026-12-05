import { type CommandBuilder } from "yargs";

import * as add from "./conf/add";
import * as view from "./conf/view";

interface ConfArgs {
	command: string;
}

// The subcommands are named here, not found by scanning a folder: a bundled CLI has no commands folder to scan.
export const builder: CommandBuilder<ConfArgs, ConfArgs> = (yargs) =>
	yargs
		.command(add as never)
		.command(view as never)
		.demandCommand();
export const command: string = "conf <command>";
export const desc: string = "Interact with the configuration";
