import type { CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import { type GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { type CleanupEmbedsArgs, cleanupEmbedsArgs } from "./cleanup-embeds.args.js";
import { runCleanupEmbeds } from "./index.js";

export const cleanupEmbedsCommand: CommandModule<GlobalArgs, CleanupEmbedsArgs> = {
	command: "embeds [channel..]",
	describe: "Hide the link-preview cards under the messages already in a text channel, keeping the links",
	builder: cleanupEmbedsArgs,
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const report = await runCleanupEmbeds({
			loaded,
			context: {
				repoRoot: argv.cwd,
				dryRun: argv.dryRun,
				...tokens,
				org: resolveOrg(argv, loaded.resolved),
			},
			limit: argv.limit,
			...(argv.channel && argv.channel.length > 0 ? { channels: argv.channel } : {}),
			...(argv.provider ? { provider: argv.provider } : {}),
			...(argv.yes ? { yes: true } : {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
