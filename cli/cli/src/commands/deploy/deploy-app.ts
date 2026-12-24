import { createEnvLookup } from "@theholocron/env-utils/lookup";
import { errorMessage } from "@theholocron/misc-utils";

import { loadConfig } from "../../config/index.js";
import { reportError } from "../../observability/logger/index.js";
import { PluginLoader } from "../../plugin/index.js";
import { runAppDeploy } from "../app-deploy/index.js";
import { parseAppEnv } from "../app-env/index.js";
import { runMigrate, spawnMigrate } from "../app-migrate/index.js";
import { applyResolvedConfig } from "../apply-resolved-config/index.js";
import { buildApp } from "../build-app/index.js";
import { stageDeploy } from "../deploy-stage/deploy-stage.js";
import { type DeployAppResult, summarizeDeploy } from "../deploy-summary/index.js";
import type { GlobalArgs } from "../global-args/index.js";
import { resolveApp, type WorkspaceApp } from "../resolve-app/index.js";
import { resolveOrg } from "../resolve-org/index.js";
import { tokenContext } from "../token-context/index.js";
import type { DeployArgs } from "./deploy.args.js";
import { runDeploy, runDeployFromFiles } from "./deploy.js";

const env = createEnvLookup();

/**
 * The `deploy <app>... --env <env>` path of the `deploy` command (spec `tool-app-deploy-sync`). Returns `false` when the
 * arguments do not name an app (no `--env`, and the value is not an app's name), so the command goes on to deploy a
 * branch as it always has; `true` once it has handled the run, setting a failing exit code on an error.
 *
 * Several apps may be named (`deploy api web admin --env production --ref <sha>`). Every name is looked up before
 * anything is deployed, so a misspelt one stops the run with nothing written; the apps then deploy one after the other,
 * and a failing app does not stop the rest, so the exit code is non-zero if any failed. The run ends with a summary of
 * each app (deployed, failed, not reached) and, when some are on the new commit and others are not, a line saying the
 * environment is on mixed releases (#3388). An app whose `deployment` option `migrate` is set runs that command first
 * (skipped by `--no-migrate`); `--no-cache` builds a `git` app without the provider's build cache.
 *
 * @param argv - The parsed arguments of `holocron deploy`.
 */
export async function deployApp(argv: GlobalArgs & DeployArgs): Promise<boolean> {
	const named = [argv.branch, ...(argv.more ?? [])].filter((name): name is string => Boolean(name));
	const lookups = [];
	for (const name of named.length > 0 ? named : [undefined]) {
		lookups.push({ name, lookup: await resolveApp(name, argv.cwd) });
	}
	if (!lookups[0]!.lookup.app && argv.env === undefined) return false;
	const fail = (message: string) => {
		reportError(`deploy: ${message}`);
		process.exitCode = 1;
		return true;
	};
	const apps: WorkspaceApp[] = [];
	for (const { name, lookup } of lookups) {
		if (lookup.app) {
			apps.push(lookup.app);
			continue;
		}
		const names = lookup.names.length ? lookup.names.join(", ") : "none found";
		return fail(
			name
				? `no app named "${name}" in this workspace (apps: ${names})`
				: `name an app, or run it from inside one (apps: ${names})`
		);
	}
	let targets;
	try {
		targets = parseAppEnv(argv.env);
	} catch (err) {
		return fail(errorMessage(err));
	}
	const tokens = tokenContext(argv.token);
	if (!tokens) return true;
	const previewKey = env.get("HOLOCRON_PREVIEW_KEY");
	// The pull request's head branch, for an app whose `previewDomain` gives each branch its own address.
	const previewBranch = env.get("HOLOCRON_PREVIEW_BRANCH");
	// A preview that calls the pull request's own API preview (#3420): the variable to set, and the API app whose host it
	// holds. The workflow sets the app only while the pull request carries the API label, so with the name alone the
	// branch's variable is taken out again.
	const previewApiEnv = env.get("HOLOCRON_PREVIEW_API_ENV");
	const previewApiApp = env.get("HOLOCRON_PREVIEW_API_APP");
	// `deploy` is run from the CLI of the repository, so the workspace root is the one every lookup found.
	const repoRoot = lookups[0]!.lookup.repoRoot;
	const results: DeployAppResult[] = apps.map((app) => ({ app: app.name }));
	try {
		for (const [index, app] of apps.entries()) {
			const report = await runAppDeploy({
				app,
				env: targets,
				...(argv.ref ? { ref: argv.ref } : {}),
				...(argv.cache === false ? { noCache: true } : {}),
				...(previewKey ? { previewKey } : {}),
				...(previewBranch ? { previewBranch } : {}),
				...(previewApiEnv
					? { previewApi: { env: previewApiEnv, ...(previewApiApp ? { app: previewApiApp } : {}) } }
					: {}),
				load: async () => {
					const loaded = await loadConfig(app.dir);
					applyResolvedConfig(argv, loaded.resolved);
					const context = {
						repoRoot: app.dir,
						dryRun: argv.dryRun,
						...tokens,
						org: resolveOrg(argv, loaded.resolved),
					};
					return { loaded, context, loader: new PluginLoader(loaded.resolved, context) };
				},
				migrate: (request) =>
					runMigrate({
						appName: app.name,
						migrate: request.migrate,
						repoRoot,
						skip: argv.migrate === false,
						dryRun: request.dryRun,
						// The variable the command reads, else the carrier a workflow passes one Environment secret in.
						value: env.get(request.migrate.env) ?? env.get("HOLOCRON_MIGRATE_VALUE"),
						print: request.print,
						spawn: spawnMigrate,
						inherit: process.env,
					}),
				build: buildApp,
				stage: stageDeploy,
				deployFiles: runDeployFromFiles,
				deployGit: runDeploy,
			});
			results[index]!.status = report.status;
			if (report.status === "fail") process.exitCode = 1;
		}
	} finally {
		// Several apps: say what became of each, also when an error ended the run, so an app it never got to is named.
		if (apps.length > 1) {
			for (const line of summarizeDeploy({ results, targets: targets.targets })) console.log(line);
		}
	}
	return true;
}
