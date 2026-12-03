import type { CommandActor } from "../detect-actor/index.js";
import type { CommandRunDeps } from "../record-command-run/index.js";

/** A finished command, as `cli.ts` knows it. */
export interface CliRunInput {
	/** yargs' `argv._`: the command words (and any left over, which are filtered). */
	words: readonly (string | number)[];
	/** The command line as typed, without the program and script (`process.argv.slice(2)`). */
	args: readonly string[];
	/** The directory the command ran in. */
	cwd: string;
	/** `Date.now()` when the command started. */
	startedAt: number;
	/** `process.exitCode` when it ended. */
	exitCode: number;
}

/** The parts of the real world `recordCliRun` uses. */
export interface CliRunDeps {
	/** The recorder's own dependencies. */
	record: CommandRunDeps;
	/** Who is running. */
	actor: CommandActor;
	/** `Date.now()`. */
	now: () => number;
	/** `owner/repo` of a directory, or `undefined` when it has no readable `origin` remote. */
	repo: (cwd: string) => Promise<string | undefined>;
}
