/** Where the CLI's own log lines are copied to while a command thread is open; `undefined` when none is. */
let sink: ((line: string) => void) | undefined;

/**
 * Start (or, with `undefined`, stop) copying the CLI logger's formatted lines to `next` (spec
 * `tech-discord-notifications-v2`, step 7). There is one at a time: a process runs one command.
 *
 * @param next - Receives each line the logger writes at `info` or above; `undefined` stops the copy.
 */
export function setLogTap(next: ((line: string) => void) | undefined): void {
	sink = next;
}

/**
 * Hand one formatted line to the tap, if one is set. A tap that throws is ignored: the logger must not be affected.
 *
 * @param line - The line, from `formatLogLine()`.
 */
export function pushToLogTap(line: string): void {
	try {
		sink?.(line);
	} catch {
		// A tap is best effort; a failing one must not change what the command logs.
	}
}
