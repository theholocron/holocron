/**
 * Commands that are not recorded: the ones that stay up for a whole session or run another command (a record would be
 * noise, or would say nothing about what was done). The menu starts the commands it runs as runs of their own, and those
 * are recorded.
 */
export const COMMAND_LOG_SKIPPED: readonly string[] = ["dev", "menu", "open requests", "start agent", "unknown"];

/**
 * Whether a command is left out of the command log: it is, or starts with, an entry of {@link COMMAND_LOG_SKIPPED}.
 *
 * @param command - The command path, `sync specs`.
 */
export function isCommandLogSkipped(command: string): boolean {
	return COMMAND_LOG_SKIPPED.some((skipped) => command === skipped || command.startsWith(`${skipped} `));
}
