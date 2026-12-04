import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { runSyncTemplates } from "./run-sync-templates/index.js";

type Args = GlobalArgs & { yes?: boolean };

export const syncTemplatesCommand: CommandModule<GlobalArgs, Args> = {
	command: "templates",
	describe:
		"Publish each templates/<type>/ folder to its <type>-template repo and tag that repo with the templates version",
	builder: (y: Argv<GlobalArgs>) =>
		y.option("yes", { type: "boolean", describe: "Write without asking (a workflow needs it)" }),
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const report = await runSyncTemplates({
			loaded,
			context: { repoRoot: argv.cwd, dryRun: argv.dryRun, ...tokens, org: resolveOrg(argv, loaded.resolved) },
			...(argv.yes ? { yes: true } : {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
