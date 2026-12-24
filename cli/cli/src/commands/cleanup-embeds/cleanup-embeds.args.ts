import type { InferArgs } from "@theholocron/kyber/flags";
import type { Argv } from "yargs";

import type { GlobalArgs } from "../global-args/index.js";

export const cleanupEmbedsArgs = (y: Argv<GlobalArgs>) =>
	y
		.option("channel", {
			type: "string",
			array: true,
			// One value per flag, so `-c sync --yes` keeps `--yes` a flag and does not take it for a channel.
			nargs: 1,
			alias: "c",
			describe:
				"A text channel to clean, with or without a leading # (repeat for more; default: alerts releases deploys sync)",
		})
		// Channels used to be positional words. A leftover word is caught here and refused, so a typo such as
		// `cleanup embeds sync` never cleans the default channels.
		.positional("words", { type: "string", array: true, hidden: true })
		.check((argv) => {
			const words = argv.words as string[];
			if (words.length > 0) {
				throw new Error(
					`cleanup embeds takes its channels with --channel, not as words (got: ${words.join(" ")}). Try: --channel ${words[0]!.replace(/^#/, "")}`
				);
			}
			return true;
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
