import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { launchGroupMenu } from "../group-menu/index.js";
import { askYesNo, pickDevice, runNativeCommand } from "../native-app/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { skillsInstallCommand } from "../skills/index.js";
import { tokenContext } from "../token-context/index.js";
import { type InstallArgs, installArgs } from "./install.args.js";

export const installCommand: CommandModule<GlobalArgs, InstallArgs> = {
	command: "install [app]",
	describe: "Install an Xcode app on a device over the copy that is there (or agent skills with `install skills`)",
	builder: (y: Argv<GlobalArgs>) => installArgs(y).command(skillsInstallCommand as never),
	handler: async (argv) => {
		if (!argv.app) {
			await launchGroupMenu("install", argv);
			return;
		}
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const terminal = Boolean(process.stdin.isTTY && process.stdout.isTTY);
		const report = await runNativeCommand({
			verb: "install",
			app: argv.app,
			register: argv.register,
			yes: Boolean(argv.yes),
			cwd: argv.cwd,
			terminal,
			context: { repoRoot: argv.cwd, dryRun: argv.dryRun, ...tokens, org: resolveOrg(argv, loaded.resolved) },
			...(argv.device ? { device: argv.device } : {}),
			...(terminal ? { ask: askYesNo, pick: pickDevice } : {}),
			load: async () => loaded,
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
