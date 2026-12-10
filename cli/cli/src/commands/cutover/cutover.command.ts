import type { Argv, CommandModule } from "yargs";

import { cutoverCiCommand } from "../cutover-ci/index.js";
import { type GlobalArgs } from "../global-args/index.js";
import { launchGroupMenu } from "../group-menu/index.js";

/** The capabilities `cutover` knows how to switch. */
const CAPABILITIES = ["ci"];

/**
 * The hidden `$0`: bare `holocron cutover` opens the menu at the group, and a capability it cannot cut over is an error
 * that names the ones it can (the group's own `$0` would open the menu for those too, and say nothing).
 */
const otherCapability: CommandModule<GlobalArgs, GlobalArgs & { capability?: string }> = {
	command: "$0 [capability]",
	describe: false,
	builder: (y: Argv<GlobalArgs>) => y.strict(false).positional("capability", { type: "string" }),
	handler: async (argv) => {
		if (argv.capability === undefined) {
			await launchGroupMenu("cutover", argv);
			return;
		}
		console.error(`cannot cut over \`${argv.capability}\`; supported: ${CAPABILITIES.join(", ")}`);
		process.exitCode = 1;
	},
};

export const cutoverCommand: CommandModule<GlobalArgs, GlobalArgs> = {
	command: "cutover",
	describe: "Switch a capability's checks over to another provider (ci), for when the usual one is down",
	builder: (y: Argv<GlobalArgs>) => y.command(cutoverCiCommand as never).command(otherCapability as never),
	handler: () => {},
};
