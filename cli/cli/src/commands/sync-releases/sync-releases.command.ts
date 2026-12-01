import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { runSyncReleases } from "./run-sync-releases/index.js";

type Args = GlobalArgs & {
	from?: string;
	to?: string;
	tag?: string;
	channel?: string;
	provider?: string;
	yes?: boolean;
};

export const syncReleasesCommand: CommandModule<GlobalArgs, Args> = {
	command: "releases",
	describe:
		"Announce a release in the `releases` channel: one message, and a thread with a line per package that changed version",
	builder: (y: Argv<GlobalArgs>) =>
		y
			.option("from", {
				type: "string",
				describe:
					"The commit the release started from (the release job's `previous`); empty counts every package",
			})
			.option("to", { type: "string", default: "HEAD", describe: "The release commit" })
			.option("tag", { type: "string", describe: "The release's tag; names it and links its GitHub release" })
			.option("channel", { type: "string", default: "releases", describe: "The channel to post in" })
			.option("provider", {
				type: "string",
				describe: "The `notifications` provider to post through, when several are configured",
			})
			.option("yes", { type: "boolean", describe: "Post without asking (a workflow needs it)" }),
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const report = await runSyncReleases({
			loaded,
			context: { repoRoot: argv.cwd, dryRun: argv.dryRun, ...tokens, org: resolveOrg(argv, loaded.resolved) },
			to: argv.to || "HEAD",
			...(argv.from ? { from: argv.from } : {}),
			...(argv.tag ? { tag: argv.tag } : {}),
			...(argv.channel ? { channel: argv.channel } : {}),
			...(argv.provider ? { provider: argv.provider } : {}),
			...(argv.yes ? { yes: true } : {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
