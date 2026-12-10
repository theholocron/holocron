import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { runCutoverCi } from "./run-cutover-ci/index.js";

type Args = GlobalArgs & { to: string; from?: string; branch?: string; status?: boolean; yes?: boolean };

export const cutoverCiCommand: CommandModule<GlobalArgs, Args> = {
	command: "ci",
	describe:
		"Start a run on another ci provider so its fallback config runs the repo's checks, for when the usual one (GitHub Actions) is down; the usual one is not turned off",
	builder: (y: Argv<GlobalArgs>) =>
		y
			.option("to", {
				type: "string",
				demandOption: true,
				describe: "The ci provider to cut over to, loaded by name (circleci)",
			})
			.option("from", {
				type: "string",
				describe:
					"The provider being left; checked against the configured ci provider (the default) and not turned off",
			})
			.option("branch", { type: "string", describe: "The branch to run on (default: the checked-out branch)" })
			.option("status", {
				type: "boolean",
				describe: "Only read: list the newest runs of the --to provider, and start nothing",
			})
			.option("yes", {
				type: "boolean",
				describe: "Start the run without asking (required without a terminal)",
			}),
	handler: async (argv) => {
		// The CLI's `.fail()` reports a rejected command line (an unknown or missing argument) and returns, and yargs then
		// runs the handler anyway. A mistyped `--dry-run` next to `--yes` must not start a run, so stop here.
		if (process.exitCode) return;
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const report = await runCutoverCi({
			loaded,
			context: { repoRoot: argv.cwd, dryRun: argv.dryRun, ...tokens, org: resolveOrg(argv, loaded.resolved) },
			to: String(argv.to),
			...(argv.from !== undefined ? { from: String(argv.from) } : {}),
			...(argv.branch !== undefined ? { branch: String(argv.branch) } : {}),
			...(argv.status ? { status: true } : {}),
			...(argv.yes ? { yes: true } : {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
