/**
 * The names that contain the query, ignoring case and the spaces around it. An empty query keeps every name.
 *
 * @example
 * ```ts
 * filterNames(["arrow", "box"], " AR "); // ["arrow"]
 * ```
 */
export function filterNames(names: readonly string[], query: string): string[] {
	const needle = query.trim().toLowerCase();

	return needle === "" ? [...names] : names.filter((name) => name.toLowerCase().includes(needle));
}
