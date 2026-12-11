import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { runUpdateCi } from "./run-update-ci/index.js";

type Args = GlobalArgs & { backup?: "on" | "off"; status?: boolean; provider: string; yes?: boolean };

export const updateCiCommand: CommandModule<GlobalArgs, Args> = {
	command: "ci",
	describe: "Turn the backup run beside GitHub Actions on or off (CircleCI), or read the switch",
	builder: (y: Argv<GlobalArgs>) =>
		y
			.option("backup", {
				choices: ["on", "off"] as const,
				describe: "Turn the backup run on or off (a cutover does not depend on it)",
			})
			.option("status", { type: "boolean", describe: "Only read the switch" })
			.option("provider", {
				type: "string",
				default: "circleci",
				describe: "The ci provider that runs the backup, loaded by name",
			})
			.option("yes", {
				type: "boolean",
				describe: "Change the switch without asking (required without a terminal)",
			}),
	handler: async (argv) => {
		// As in `cutover ci`: a rejected command line is reported and yargs still runs the handler, which must not write.
		if (process.exitCode) return;
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const report = await runUpdateCi({
			loaded,
			context: { repoRoot: argv.cwd, dryRun: argv.dryRun, ...tokens, org: resolveOrg(argv, loaded.resolved) },
			provider: String(argv.provider),
			...(argv.backup !== undefined ? { backup: argv.backup } : {}),
			...(argv.status ? { status: true } : {}),
			...(argv.yes ? { yes: true } : {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
