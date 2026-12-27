/**
 * The build number after the highest one Apple has: the last dotted part plus one (`42` to `43`, `1.2.9` to `1.2.10`). It
 * is used for the archive only; no file in the repository changes. `undefined` when the last part is not a number, so a
 * release says so and stops instead of guessing.
 *
 * @param latest - The highest build number Apple has, or `undefined` when it has none.
 */
export function nextBuildNumber(latest: string | undefined): string | undefined {
	if (latest === undefined) return "1";
	const parts = latest.split(".");
	const last = parts.pop() ?? "";
	if (!/^\d+$/.test(last)) return undefined;
	return [...parts, String(Number.parseInt(last, 10) + 1)].join(".");
}
