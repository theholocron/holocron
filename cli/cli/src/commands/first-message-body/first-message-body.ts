/**
 * The text of a post's first message without the footer the provider ends it with (`-# sync: <key> | <state>`), found
 * among its recent messages (newest first) by that footer; `undefined` when the message is not among them, as when the
 * thread is longer than one read.
 */
export function firstMessageBody(messages: readonly string[], key: string): string | undefined {
	const footer = `-# sync: ${key} |`;
	for (const message of messages) {
		const at = message.lastIndexOf(`\n\n${footer}`);
		if (at >= 0) return message.slice(0, at);
	}
	return undefined;
}
