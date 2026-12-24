/**
 * The repository and number a post's key names, the inverse of `prKey()`: `owner/repo#123` gives
 * `{ repo: "owner/repo", number: 123 }`; any other text gives `undefined`.
 */
export function parsePrKey(key: string | undefined): { repo: string; number: number } | undefined {
	const match = /^([^/#\s]+\/[^/#\s]+)#(\d+)$/.exec(key ?? "");
	return match ? { repo: match[1]!, number: Number(match[2]) } : undefined;
}
