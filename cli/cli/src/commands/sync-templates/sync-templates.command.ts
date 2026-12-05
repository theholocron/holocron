import { isCI } from "@theholocron/env-utils/lookup";
import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { getLogger } from "../../observability/logger/index.js";
import { PluginLoader } from "../../plugin/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { resolveEnvironmentId } from "../secrets-sync/resolve-environment-id/index.js";
import { tokenContext } from "../token-context/index.js";
import { readTemplatesToken } from "./read-templates-token/index.js";
import { runSyncTemplates } from "./run-sync-templates/index.js";

type Args = GlobalArgs & { yes?: boolean; template?: string[] };

export const syncTemplatesCommand: CommandModule<GlobalArgs, Args> = {
	command: "templates",
	describe:
		"Publish each templates/<type>/ folder to its <type>-template repo and tag that repo with the templates version",
	builder: (y: Argv<GlobalArgs>) =>
		y
			.option("yes", { type: "boolean", describe: "Write without asking (a workflow needs it)" })
			.option("template", {
				type: "array",
				string: true,
				describe:
					"Publish only this template (repeatable, e.g. --template base --template cli); all when absent",
			}),
	handler: async (argv) => {
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const org = resolveOrg(argv, loaded.resolved);
		// A maintainer's terminal reads the templates token from the `ci` Environment, so there is nothing to copy.
		const read = await readTemplatesToken({
			cwd: argv.cwd,
			loaded,
			tokens,
			env: process.env,
			ci: isCI(),
			resolveEnvironment: (layer) => resolveEnvironmentId(layer, { repoRoot: argv.cwd }),
			makeLoader: () => new PluginLoader(loaded.resolved, { repoRoot: argv.cwd, dryRun: false, ...tokens, org }),
		});
		if (read.note) getLogger().warn(`sync templates: ${read.note}`);
		const used = read.token ? { cliTokens: { github: read.token } } : tokens;
		const report = await runSyncTemplates({
			loaded,
			context: { repoRoot: argv.cwd, dryRun: argv.dryRun, ...used, org },
			...(argv.yes ? { yes: true } : {}),
			...(argv.template?.length ? { only: argv.template } : {}),
		});
		if (report.status === "fail") process.exitCode = 1;
	},
};
