import { style } from "@theholocron/kyber/ui";

import type { MigrateReport, RunMigrateInput } from "./app-migrate.type.js";

/**
 * Runs an app's `migrate` command before it is deployed (`deployment` option `migrate`), in the workspace root, with the
 * variable `migrate.env` set to the target the run was given. The command is the app's own config, like a workflow step,
 * and runs through `sh -c`; the value reaches it only as an environment variable, never in the command text, and is never
 * printed. With no value the command does not run (a migration against an unnamed target could pick a wrong one), and a
 * command that exits non-zero fails the report, so the caller deploys nothing.
 *
 * @param input - The app, its option, the value and the seams.
 */
export function runMigrate(input: RunMigrateInput): MigrateReport {
	const { appName, migrate, print } = input;
	if (input.skip) {
		return { status: "skipped", message: `${appName}: --no-migrate, so \`${migrate.run}\` was not run` };
	}
	if (input.dryRun) {
		const message = `would: run \`${migrate.run}\` with ${migrate.env} set, before deploying ${appName}`;
		print(`  ${style.dim(`… ${message}`)}`);
		return { status: "dry-run", message };
	}
	if (!input.value) {
		const message = `${appName}: \`migrate\` needs ${migrate.env} (or HOLOCRON_MIGRATE_VALUE) in the environment; nothing was deployed. Pass --no-migrate to skip the migration`;
		print(`  ${style.fail(message)}`);
		return { status: "fail", message };
	}
	print(`  ${style.dim(`migrating: ${migrate.run} (${migrate.env} is set)`)}`);
	input.logger?.info({ app: appName, command: migrate.run, env: migrate.env }, "deploy: migrating");
	// The value goes in through the child's environment alone; the carrier variable is not passed on.
	const { HOLOCRON_MIGRATE_VALUE: _carrier, ...rest } = input.inherit;
	const run = input.spawn(migrate.run, { cwd: input.repoRoot, env: { ...rest, [migrate.env]: input.value } });
	if (run.status === 0) return { status: "ok", message: `${appName}: migrated` };
	const message = `${appName}: \`${migrate.run}\` failed${run.error ? `: ${run.error.message}` : ` (exit ${run.status ?? "signal"})`}; nothing was deployed`;
	print(`  ${style.fail(message)}`);
	return { status: "fail", message };
}
