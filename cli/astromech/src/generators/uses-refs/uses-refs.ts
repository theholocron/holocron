/**
 * The value of every `uses:` key of a workflow's text, in order (`theholocron/holocron/ci/actions/setup@ci-v1`,
 * `./.github/actions/x`), for a step (`- uses: ...`) or a job (`uses: ...`). A line scan, not a pattern over the whole text.
 *
 * @param text - The workflow's text.
 */
export function usesRefs(text: string): string[] {
	const refs: string[] = [];
	for (const line of text.split("\n")) {
		const trimmed = line.trimStart();
		const key = trimmed.startsWith("- ") ? trimmed.slice(2).trimStart() : trimmed;
		if (key.startsWith("uses: ")) refs.push(key.slice("uses: ".length).trim());
	}
	return refs;
}
