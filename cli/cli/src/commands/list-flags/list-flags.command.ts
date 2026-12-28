import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { runListFlags } from "./run-list-flags/index.js";

type Args = GlobalArgs & { app?: string };

export const listFlagsCommand: CommandModule<GlobalArgs, Args> = {
	command: "flags [app]",
	describe: "List each app's feature flags with the value every environment serves now",
	builder: (y: Argv<GlobalArgs>) =>
		y.positional("app", { type: "string", describe: "Only this app (default: every app that declares flags)" }),
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const report = await runListFlags({
			loaded,
			context: { repoRoot: argv.cwd, dryRun: false, ...tokens, org: resolveOrg(argv, loaded.resolved) },
			...(argv.app ? { app: argv.app } : {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
