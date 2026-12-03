import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { runSyncPrs } from "./run-sync-prs/index.js";

type Args = GlobalArgs & { provider?: string; yes?: boolean; repo?: string[] };

export const syncPrsCommand: CommandModule<GlobalArgs, Args> = {
	command: "prs",
	describe:
		"Keep the pull request forum's posts in step with GitHub: tag, title and first message, and archive finished ones",
	builder: (y: Argv<GlobalArgs>) =>
		y
			.option("provider", {
				type: "string",
				describe: "The `notifications` provider to write through, when several are configured",
			})
			.option("repo", {
				type: "string",
				array: true,
				describe:
					"Only this repository (owner/name); repeat for more. Default: every repository that has posts",
			})
			.option("yes", { type: "boolean", describe: "Change the posts without asking (a scheduled run needs it)" }),
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const report = await runSyncPrs({
			loaded,
			context: { repoRoot: argv.cwd, dryRun: argv.dryRun, ...tokens, org: resolveOrg(argv, loaded.resolved) },
			...(argv.provider ? { provider: argv.provider } : {}),
			...(argv.repo && argv.repo.length > 0 ? { repos: argv.repo } : {}),
			...(argv.yes ? { yes: true } : {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
