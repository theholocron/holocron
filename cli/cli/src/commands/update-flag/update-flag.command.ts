import { confirm } from "@inquirer/prompts";
import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { runUpdateFlag } from "./run-update-flag/index.js";

type Args = GlobalArgs & { app: string; key: string; env: string; value: string; yes: boolean };

export const updateFlagCommand: CommandModule<GlobalArgs, Args> = {
	command: "flag <app> <key>",
	describe: "Set the value one environment serves for a feature flag; production always asks first, even with --yes",
	builder: (y: Argv<GlobalArgs>) =>
		y
			.positional("app", { type: "string", demandOption: true, describe: "The app's name" })
			.positional("key", { type: "string", demandOption: true, describe: "The flag's key" })
			.option("env", { type: "string", demandOption: true, describe: "The environment to change" })
			.option("value", {
				type: "string",
				demandOption: true,
				describe: "The new value (true or false, a number, JSON, or text)",
			})
			.option("yes", {
				type: "boolean",
				default: false,
				describe: "Change a non-production environment without asking (production always asks)",
			}),
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const terminal = process.stdin.isTTY === true;
		const report = await runUpdateFlag({
			loaded,
			context: { repoRoot: argv.cwd, dryRun: argv.dryRun, ...tokens, org: resolveOrg(argv, loaded.resolved) },
			app: argv.app,
			key: argv.key,
			environment: argv.env,
			value: argv.value,
			...(argv.yes ? { yes: true } : {}),
			...(terminal ? { confirm: (message: string) => confirm({ message, default: false }) } : {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
