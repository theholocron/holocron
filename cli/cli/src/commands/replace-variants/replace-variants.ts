/**
 * Replace every search string of `variants` in `content` in ONE pass, longest
 * search string first, so text a replacement wrote is never searched again
 * (a new name that contains the template's slug is not grown by the next
 * variant's pass). A search string listed twice keeps its first replacement.
 */
export function replaceVariants(content: string, variants: ReadonlyArray<readonly [string, string]>): string {
	const lookup = new Map<string, string>();
	for (const [search, replacement] of variants) {
		if (search !== "" && !lookup.has(search)) lookup.set(search, replacement);
	}
	if (lookup.size === 0) return content;
	const pattern = [...lookup.keys()]
		.sort((a, b) => b.length - a.length)
		.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
		.join("|");
	return content.replace(new RegExp(pattern, "g"), (match) => lookup.get(match) as string);
}
