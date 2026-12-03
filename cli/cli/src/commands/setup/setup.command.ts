import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import { councilSetupCommand } from "../council-setup/index.js";
import { type GlobalArgs } from "../global-args/index.js";
import { notificationsSetupCommand } from "../notifications-setup/notifications-setup.command.js";
import { projectSetupCommand } from "../project/project-setup/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { runSetup } from "./index.js";
import { type SetupArgs, setupArgs } from "./setup.args.js";

export const setupCommand: CommandModule<GlobalArgs, SetupArgs> = {
	command: "setup",
	describe: "Apply infra setup actions across every configured capability",
	builder: (y: Argv<GlobalArgs>) =>
		setupArgs(y)
			.command(notificationsSetupCommand as never)
			.command(councilSetupCommand as never)
			.command(projectSetupCommand as never),
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const report = await runSetup({
			loaded,
			context: {
				repoRoot: argv.cwd,
				dryRun: argv.dryRun,
				...(argv.repo ? { repo: argv.repo } : {}),
				...tokens,
				org: resolveOrg(argv, loaded.resolved),
			},
			...(argv.hooks !== undefined ? { hooks: argv.hooks } : {}),
			...(argv.yes ? { yes: true } : {}),
		});
		if (report.summary.fail > 0) {
			process.exitCode = 1;
		}
	},
};
