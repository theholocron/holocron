import type { InferArgs } from "@theholocron/kyber/flags";
import type { Argv } from "yargs";

import type { GlobalArgs } from "../global-args/index.js";

export const cleanupEmbedsArgs = (y: Argv<GlobalArgs>) =>
	y
		.positional("channel", {
			type: "string",
			array: true,
			describe: "The text channels to clean (default: alerts releases deploys sync)",
		})
		.option("limit", {
			type: "number",
			default: 200,
			describe: "How many of the newest messages to read in each channel (1 to 1000)",
		})
		.option("provider", {
			type: "string",
			describe: "Which notifications provider, when several can hide link previews",
		})
		.option("yes", {
			type: "boolean",
			describe: "Edit the messages without asking (required without a terminal)",
		});

export type CleanupEmbedsArgs = InferArgs<typeof cleanupEmbedsArgs>;
