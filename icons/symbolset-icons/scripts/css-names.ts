/** One name a Symbolset stylesheet gives a character. */
export interface CssName {
	/** The class name without the `ss-` prefix (`.ss-check` is `check`). */
	name: string;
	/** The character the class draws with `:before`. */
	character: string;
}

/**
 * Reads the names a Symbolset stylesheet gives its characters, in file order: a rule such as
 * `.ss-check:before,.ss-check.right:after{content:'✓'}` names the character `✓` "check". Later rules for a character
 * already named (the "Legacy classes" at the end of a file) are aliases; {@link extractSet} sorts that out.
 */
export function parseCssNames(css: string): CssName[] {
	const names: CssName[] = [];

	for (const match of css.matchAll(/\.ss-([a-z0-9-]+):before\s*,[^{]*\{\s*content:\s*(['"])(.*?)\2\s*\}/g)) {
		const character = match[3]!;

		// A rule with no character in it has nothing to draw (the stylesheet's own helper rules).
		if (character !== "") {
			names.push({ character, name: match[1]! });
		}
	}

	return names;
}
