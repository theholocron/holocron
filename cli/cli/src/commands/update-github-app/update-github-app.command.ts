import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import { runUpdateGitHubApp } from "./run-update-github-app/index.js";

type Args = GlobalArgs & { layer?: string; app?: string; suspend?: boolean; resume?: boolean; yes?: boolean };

export const updateGitHubAppCommand: CommandModule<GlobalArgs, Args> = {
	command: "github-app",
	describe:
		"Suspend or resume a registered GitHub App's installations (dev, preview or prod), so it is sent no webhooks",
	builder: (y: Argv<GlobalArgs>) =>
		y
			.option("layer", {
				type: "string",
				describe: "The githubApps instance of this layer (dev, preview or prod)",
			})
			.option("app", { type: "string", describe: "The githubApps instance with this name" })
			.option("suspend", { type: "boolean", describe: "Suspend its installations", conflicts: "resume" })
			.option("resume", { type: "boolean", describe: "Resume its installations", conflicts: "suspend" })
			.option("yes", { type: "boolean", describe: "Change it without asking (required without a terminal)" })
			.check((argv) => {
				if (!argv.suspend && !argv.resume) throw new Error("say what to do: --suspend or --resume");
				return true;
			}),
	handler: async (argv) => {
		// As in `update ci`: a rejected command line is reported and yargs still runs the handler, which must not write.
		if (process.exitCode) return;
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const report = await runUpdateGitHubApp({
			loaded,
			context: { repoRoot: argv.cwd, dryRun: argv.dryRun, ...tokens, org: resolveOrg(argv, loaded.resolved) },
			action: argv.suspend ? "suspend" : "resume",
			...(argv.layer !== undefined ? { layer: String(argv.layer) } : {}),
			...(argv.app !== undefined ? { app: String(argv.app) } : {}),
			...(argv.yes ? { yes: true } : {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
