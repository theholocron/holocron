/**
 * The marker that ends a release's message: Discord's small-text line, so it is quiet to read, carrying the release id
 * between brackets. The closing bracket matters: a marker looked for as text must not match the next release's id
 * (`v5.0.0-alpha.1` is a prefix of `v5.0.0-alpha.10`).
 *
 * @param id - The release's id: its tag, or the two commits.
 */
export function releaseMarker(id: string): string {
	return `-# release [${id}]`;
}
