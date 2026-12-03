/**
 * Takes `--dry-run` (and `--dry-run=true`) out of a command's arguments, leaving everything after a bare `--` alone:
 * that part belongs to the tool the command forwards to.
 *
 * @param args - The command's arguments.
 * @returns The same arguments, for a real run.
 */
export function withoutDryRun(args: string[]): string[] {
	const stop = args.indexOf("--");
	const own = stop === -1 ? args : args.slice(0, stop);
	const rest = stop === -1 ? [] : args.slice(stop);
	return [...own.filter((arg) => arg !== "--dry-run" && !arg.startsWith("--dry-run=")), ...rest];
}
