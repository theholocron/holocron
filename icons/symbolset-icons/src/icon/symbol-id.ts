// No imports: the generator (`scripts/`) reads this file under Node, outside the bundler.

/** The side of the square every icon is drawn on. Every symbol's `viewBox` is `0 0 CANVAS CANVAS`. */
export const CANVAS = 2048;

/** The prefix of every symbol id in a sprite, so two sets on one page never share an id. */
export const ID_PREFIX = "ss-";

/**
 * The id of the `<symbol>` that draws an icon: `ss-<set>-<name>`.
 *
 * @example
 * ```ts
 * symbolId("standard", "check"); // "ss-standard-check"
 * ```
 */
export function symbolId(set: string, name: string): string {
	return `${ID_PREFIX}${set}-${name}`;
}
