import type { CliRunInput } from "../record-cli-run/index.js";

/** A command as it starts: what is known before it runs. */
export interface ThisRunStart {
	/** yargs' `argv._`. */
	words: readonly (string | number)[];
	/** The command line as typed, without the program and script (`process.argv.slice(2)`). */
	args: readonly string[];
	/** The directory the command runs in. */
	cwd: string;
	/** `--org`, when given. */
	org?: string;
}

/** A finished command: {@link CliRunInput} (the same words and arguments as at the start). */
export type ThisRunInput = CliRunInput;

/** A command being recorded, as `cli.ts` holds it. */
export interface ThisRun {
	/**
	 * Record the command that just ended and close its thread. Never throws and never changes the exit code or the output.
	 *
	 * @param input - The finished command.
	 */
	record(input: ThisRunInput): Promise<void>;
}
