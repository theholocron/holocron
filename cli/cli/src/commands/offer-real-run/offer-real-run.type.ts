/** What `offerRealRun()` reads and does, so a test needs no terminal, prompt or child process. */
export interface OfferRealRunInput {
	/** The command words that ran (`["sync", "secrets"]`), as yargs parsed them. */
	words: string[];
	/** The arguments the command was started with, without the program and script (`process.argv.slice(2)`). */
	args: string[];
	/** Whether the run was a dry run (`--dry-run`). */
	dryRun: boolean;
	/** The exit code the dry run ended with. */
	exitCode: number;
	/** Whether a person is at the terminal: input and output are both a terminal. */
	interactive: boolean;
	/** Whether this is a CI run. */
	ci: boolean;
	/** Whether this run is the menu's own dry-run preview, which asks its own question. */
	preview: boolean;
	/** Whether the command honours `--dry-run`. */
	supportsDryRun: (words: string[]) => boolean;
	/** Asks the question. */
	confirm: (message: string) => Promise<boolean>;
	/** Runs the CLI again with these arguments and resolves with its exit code. */
	spawn: (args: string[]) => Promise<number>;
}
