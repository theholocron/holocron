import type { InferArgs } from "@theholocron/kyber/flags";
import type { Argv } from "yargs";

import type { GlobalArgs } from "../global-args/index.js";

export const newInstanceArgs = (y: Argv<GlobalArgs>) =>
	y
		.positional("app", {
			type: "string",
			describe: "The app (a folder under apps/) whose `deployment` options declare the instance",
		})
		.option("env", {
			type: "string",
			default: "preview",
			describe: "The instance to make: the one the app declares under `instances` (only `preview` today)",
		})
		.option("yes", {
			type: "boolean",
			default: false,
			describe: "Make the instance without the one question before the first write (required without a terminal)",
		});

export type NewInstanceArgs = InferArgs<typeof newInstanceArgs>;
