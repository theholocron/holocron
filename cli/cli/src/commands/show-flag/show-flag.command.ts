import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { runShowFlag } from "./run-show-flag/index.js";

type Args = GlobalArgs & { app: string; key: string };

export const showFlagCommand: CommandModule<GlobalArgs, Args> = {
	command: "flag <app> <key>",
	describe: "Show one feature flag: type, description, allowed values and what each environment serves now",
	builder: (y: Argv<GlobalArgs>) =>
		y
			.positional("app", { type: "string", demandOption: true, describe: "The app's name" })
			.positional("key", { type: "string", demandOption: true, describe: "The flag's key" }),
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const report = await runShowFlag({
			loaded,
			context: { repoRoot: argv.cwd, dryRun: false, ...tokens, org: resolveOrg(argv, loaded.resolved) },
			app: argv.app,
			key: argv.key,
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
