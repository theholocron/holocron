import { spawnSync } from "node:child_process";

import type { MigrateSpawn } from "./app-migrate.type.js";

/**
 * Runs a migration command through `sh -c` in `cwd`, with `env` as its whole environment and its output shown. The
 * command text is the app's own config; nothing from the environment is spliced into it.
 *
 * @param command - The shell command.
 * @param options - The folder to run in and the environment the command gets.
 */
export const spawnMigrate: MigrateSpawn = (command, options) => {
	const run = spawnSync("sh", ["-c", command], { cwd: options.cwd, env: options.env, stdio: "inherit" });
	return { status: run.status, ...(run.error ? { error: run.error } : {}) };
};
