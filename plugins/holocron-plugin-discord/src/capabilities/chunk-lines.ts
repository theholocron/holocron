/** Discord's limit on the text of one message. */
export const DISCORD_MESSAGE_LIMIT = 2000;

/**
 * Packs `lines` into messages of at most `limit` characters, one line per row and never splitting a line across
 * two messages. A single line longer than the limit is cut to fit, since no message can hold it.
 */
export function chunkLines(lines: readonly string[], limit = DISCORD_MESSAGE_LIMIT): string[] {
	const chunks: string[] = [];
	let current = "";
	for (const raw of lines) {
		const line = raw.length > limit ? raw.slice(0, limit) : raw;
		const next = current === "" ? line : `${current}\n${line}`;
		if (next.length <= limit) {
			current = next;
			continue;
		}
		chunks.push(current);
		current = line;
	}
	if (current !== "") chunks.push(current);
	return chunks;
}
