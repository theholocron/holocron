import type { Argv, CommandModule } from "yargs";

import { loadConfig } from "../../config/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import { type GlobalArgs } from "../global-args/index.js";
import { ideasSyncCommand } from "../ideas-sync/index.js";
import { notificationsSyncRolesCommand } from "../notifications-sync-roles/notifications-sync-roles.command.js";
import { resolveOrg } from "../resolve-org/index.js";
import { secretsSyncCommand } from "../secrets-sync/secrets-sync.command.js";
import { specsSyncCommand } from "../specs-sync/specs-sync.command.js";
import { syncFlagsCommand } from "../sync-flags/index.js";
import { syncGithubCommand } from "../sync-github/sync-github.command.js";
import { syncIncidentsCommand } from "../sync-incidents/index.js";
import { syncIssuesCommand } from "../sync-issues/index.js";
import { syncPrsCommand } from "../sync-prs/index.js";
import { syncReadmeCommand } from "../sync-readme/sync-readme.command.js";
import { syncReleasesCommand } from "../sync-releases/index.js";
import { syncRequestsCommand } from "../sync-requests/index.js";
import { syncTemplatesCommand } from "../sync-templates/index.js";
import { syncToolingCommand } from "../sync-tooling/index.js";
import { tokenContext } from "../token-context/index.js";
import { runSync } from "./index.js";
import { type SyncArgs, syncArgs } from "./sync.args.js";
import { syncApp } from "./sync-app.js";

export const syncCommand: CommandModule<GlobalArgs, SyncArgs> = {
	command: "sync [steps..]",
	describe:
		"Sync state from config to the provider and local files (labels, properties, teams, topics, keywords, description, homepage, readme, workflows, config, scripts, wiki)",
	builder: (y: Argv<GlobalArgs>) =>
		syncArgs(y)
			.command(syncGithubCommand as never)
			.command(syncIssuesCommand as never)
			.command(syncIncidentsCommand as never)
			.command(syncPrsCommand as never)
			.command(syncReleasesCommand as never)
			.command(syncFlagsCommand as never)
			.command(syncTemplatesCommand as never)
			.command(syncReadmeCommand as never)
			.command(ideasSyncCommand as never)
			.command(syncToolingCommand as never)
			.command(syncRequestsCommand as never)
			.command(specsSyncCommand as never)
			.command(secretsSyncCommand as never)
			.command(notificationsSyncRolesCommand as never),
	handler: async (argv) => {
		// `sync <app> --env prod`: an app of the workspace by name, or the one the working folder is in (spec
		// `tool-app-deploy-sync`). Only with `--env` or a first value that is not a step, so the steps run as before.
		if (argv.env !== undefined || argv.steps?.[0] !== undefined) {
			const handled = await syncApp(argv);
			if (handled) return;
		}
		const tokens = tokenContext(argv.token);
		if (!tokens) return;
		const loaded = await loadConfig(argv.cwd);
		applyResolvedConfig(argv, loaded.resolved);
		const report = await runSync({
			loaded,
			context: {
				repoRoot: argv.cwd,
				dryRun: argv.dryRun,
				...(argv.repo ? { repo: argv.repo } : {}),
				...tokens,
				org: resolveOrg(argv, loaded.resolved),
			},
			...(argv.steps && argv.steps.length > 0 ? { steps: argv.steps } : {}),
		});
		if (report.summary.fail > 0) {
			process.exitCode = 1;
		}
	},
};
