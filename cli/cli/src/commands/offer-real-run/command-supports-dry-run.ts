/**
 * Whether the command that ran honours `--dry-run`: the longest leading run of `words` (up to three) that names a
 * registered command decides, so `sync secrets --env ci` is `sync secrets`.
 *
 * @param words - The command words yargs parsed.
 * @param entries - The registered commands.
 * @returns `true` when that command declares `supportsDryRun`.
 */
export function commandSupportsDryRun(
	words: string[],
	entries: readonly { name: string; supportsDryRun?: boolean }[]
): boolean {
	for (const length of [3, 2, 1]) {
		const name = words.slice(0, length).join(" ");
		const entry = entries.find((e) => e.name === name);
		if (entry) return entry.supportsDryRun === true;
	}
	return false;
}
