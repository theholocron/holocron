import type { InferArgs } from "@theholocron/kyber/flags";
import type { Argv } from "yargs";

import type { GlobalArgs } from "../global-args/index.js";
import { COMPLETION_SHELLS } from "./completion.type.js";

export const completionArgs = (y: Argv<GlobalArgs>) =>
	y.option("shell", {
		type: "string",
		choices: COMPLETION_SHELLS,
		describe: "Shell to write the script for (default: the one named by $SHELL)",
	});

export type CompletionArgs = InferArgs<typeof completionArgs>;
