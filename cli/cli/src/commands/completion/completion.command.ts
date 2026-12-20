import { createEnvLookup } from "@theholocron/env-utils/lookup";
import type { CommandModule } from "yargs";

import type { GlobalArgs } from "../global-args/index.js";
import { type CompletionArgs, completionArgs } from "./completion.args.js";
import { completionScript } from "./completion.js";
import { detectShell } from "./detect-shell/index.js";

const env = createEnvLookup();

export const completionCommand: CommandModule<GlobalArgs, CompletionArgs> = {
	command: "completion",
	describe: "Print the shell completion script (bash or zsh); it writes nothing",
	builder: completionArgs,
	handler: (argv) => {
		const shell = argv.shell ?? detectShell(env.get("SHELL"));
		if (shell !== "bash" && shell !== "zsh") {
			throw new Error("Cannot tell the shell from $SHELL; pass --shell bash or --shell zsh.");
		}
		process.stdout.write(completionScript(shell));
	},
};
