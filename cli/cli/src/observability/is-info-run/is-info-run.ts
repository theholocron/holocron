/** Arguments that print help or the version instead of running a command. */
const INFO_FLAGS = new Set(["--help", "-h", "--version", "-v"]);

/**
 * Whether the command line asks for help or the version: such a run is not a command that ran, so it is neither recorded
 * nor given a thread.
 *
 * @param args - The command line as typed, without the program and script.
 */
export function isInfoRun(args: readonly string[]): boolean {
	return args.some((arg) => INFO_FLAGS.has(arg));
}
