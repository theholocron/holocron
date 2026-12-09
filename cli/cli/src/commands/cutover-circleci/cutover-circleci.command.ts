import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { runCutoverCircleci } from "./run-cutover-circleci/index.js";

type Args = GlobalArgs & { branch?: string; status?: boolean; yes?: boolean };

export const cutoverCircleciCommand: CommandModule<GlobalArgs, Args> = {
	command: "circleci",
	describe:
		"Start a CircleCI pipeline with the holocron_cutover parameter set, so the generated fallback config runs the repo's checks while GitHub Actions is down",
	builder: (y: Argv<GlobalArgs>) =>
		y
			.option("branch", { type: "string", describe: "The branch to run on (default: the checked-out branch)" })
			.option("status", {
				type: "boolean",
				describe: "Only read: list the workflows of the project's latest pipelines, and start nothing",
			})
			.option("yes", {
				type: "boolean",
				describe: "Start the pipeline without asking (required without a terminal)",
			}),
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const report = await runCutoverCircleci({
			loaded,
			context: { repoRoot: argv.cwd, dryRun: argv.dryRun, ...tokens, org: resolveOrg(argv, loaded.resolved) },
			...(argv.branch !== undefined ? { branch: String(argv.branch) } : {}),
			...(argv.status ? { status: true } : {}),
			...(argv.yes ? { yes: true } : {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
