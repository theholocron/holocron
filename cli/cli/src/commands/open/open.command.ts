import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { launchGroupMenu } from "../group-menu/index.js";
import { askYesNo, runNativeCommand } from "../native-app/index.js";
import { openRequestsCommand } from "../open-requests/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";

type OpenArgs = GlobalArgs & { app?: string; yes?: boolean };

export const openCommand: CommandModule<GlobalArgs, OpenArgs> = {
	command: "open [app]",
	describe: "Open an Xcode app's project in Xcode (or a tool with what it needs filled in from the vault)",
	builder: (y: Argv<GlobalArgs>) =>
		y
			.positional("app", {
				type: "string",
				describe:
					"An Xcode app of this repository, as `apps[].name` names it (`open requests` opens a request tool)",
			})
			// Not global: `open requests` has its own `--yes`.
			.option("yes", {
				type: "boolean",
				global: false,
				describe: "Go ahead without asking (required without a terminal)",
			})
			.command(openRequestsCommand as never),
	handler: async (argv) => {
		if (!argv.app) {
			await launchGroupMenu("open", argv);
			return;
		}
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const terminal = Boolean(process.stdin.isTTY && process.stdout.isTTY);
		const report = await runNativeCommand({
			verb: "open",
			app: argv.app,
			register: false,
			yes: Boolean(argv.yes),
			cwd: argv.cwd,
			terminal,
			context: { repoRoot: argv.cwd, dryRun: argv.dryRun, ...tokens, org: resolveOrg(argv, loaded.resolved) },
			...(terminal ? { ask: askYesNo } : {}),
			load: async () => loaded,
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
