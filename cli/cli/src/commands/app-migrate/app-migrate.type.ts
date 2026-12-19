import type { Logger } from "@theholocron/observability/core";

/** An app's `deployment` option `migrate`: the command to run before a deploy and the variable it reads its target from. */
export interface AppMigrate {
	/** The shell command, run in the repository root (`pnpm --filter @rando/db db:migrate`). */
	run: string;
	/** The name of the variable the command reads, which holds its target (a database connection string). */
	env: string;
}

/** What {@link runMigrate} did. */
export interface MigrateReport {
	/** `skipped` when the run was told not to migrate, `dry-run` when it ran nothing. */
	status: "ok" | "fail" | "dry-run" | "skipped";
	message: string;
}

/** What {@link runMigrate} runs the command through (`spawnSync`), so a test needs no child process. */
export type MigrateSpawn = (
	command: string,
	options: { cwd: string; env: Record<string, string | undefined> }
) => { status: number | null; error?: Error };

/** Input to {@link runMigrate}. */
export interface RunMigrateInput {
	/** The app folder's name, for the report. */
	appName: string;
	migrate: AppMigrate;
	/** The workspace root the command runs in. */
	repoRoot: string;
	/** `--no-migrate`. */
	skip?: boolean;
	dryRun?: boolean;
	/** The value of the named variable, if the environment holds it. */
	value?: string;
	print: (line: string) => void;
	logger?: Logger;
	spawn: MigrateSpawn;
	/** The variables the command inherits (the process environment). */
	inherit: Record<string, string | undefined>;
}
