import { CANVAS } from "../src/icon/symbol-id.ts";
import { parseCssNames } from "./css-names.ts";
import { transformPath } from "./path.ts";
import { type FontGlyph, parseSvgFont } from "./svg-font.ts";

/** One icon, ready for a sprite. */
export interface ExtractedIcon {
	/** The icon's name. */
	name: string;
	/** The outline in the 2048 square, y down. */
	d: string;
}

/** What a set's font and stylesheet hold, as icons. */
export interface ExtractedSet {
	/** The set's id (`standard`). */
	id: string;
	/** The font's units per em, before scaling. */
	unitsPerEm: number;
	/** The icons, in the stylesheet's order. */
	icons: ExtractedIcon[];
	/** Other names for an icon (the stylesheet's legacy classes): alias to name. */
	aliases: Record<string, string>;
	/** Names the stylesheet gives that no glyph answers to. They are left out. */
	unmatched: string[];
	/** How many glyphs with an outline no name points at (letters, ligature helpers). They are left out. */
	unnamedGlyphs: number;
}

/**
 * Finds the glyph a stylesheet character points at. A few stylesheets (SS Glyphish Filled) write a character from
 * the astral planes (U+1F50E) in the font and its private-use twin (U+F50E) in the CSS, so the twin is tried too.
 */
function findGlyph(byCharacter: Map<string, FontGlyph>, character: string): FontGlyph | undefined {
	const direct = byCharacter.get(character);

	if (direct) {
		return direct;
	}

	const [first] = [...character];
	const codePoint = first?.codePointAt(0);

	if (codePoint !== undefined && character === first && codePoint >= 0xe000 && codePoint <= 0xffff) {
		return byCharacter.get(String.fromCodePoint(codePoint + 0x10000));
	}

	return undefined;
}

/**
 * Turns a set's SVG font and stylesheet into named icons: each glyph's outline is scaled to the 2048 square
 * and flipped, because an SVG font's y axis points up and an SVG's points down.
 *
 * @param id - The set's id, such as `standard` for `ss-standard`.
 * @param svg - The text of `webfonts/<set>.svg`.
 * @param css - The text of `webfonts/<set>.css`.
 */
export function extractSet(id: string, svg: string, css: string): ExtractedSet {
	const font = parseSvgFont(svg);
	const scale = CANVAS / font.unitsPerEm;
	const byCharacter = new Map<string, FontGlyph>();

	for (const glyph of font.glyphs) {
		if (glyph.unicode !== undefined && glyph.d !== "" && !byCharacter.has(glyph.unicode)) {
			byCharacter.set(glyph.unicode, glyph);
		}
	}

	const icons: ExtractedIcon[] = [];
	const aliases: Record<string, string> = {};
	const unmatched: string[] = [];
	const used = new Set<FontGlyph>();
	const nameOf = new Map<FontGlyph, string>();

	for (const { character, name } of parseCssNames(css)) {
		const glyph = findGlyph(byCharacter, character);

		if (!glyph) {
			unmatched.push(name);
			continue;
		}

		const first = nameOf.get(glyph);

		if (first !== undefined) {
			if (first !== name) {
				aliases[name] = first;
			}

			continue;
		}

		nameOf.set(glyph, name);
		used.add(glyph);
		icons.push({ d: transformPath(glyph.d, { height: CANVAS, scale }), name });
	}

	return {
		aliases,
		icons,
		id,
		unitsPerEm: font.unitsPerEm,
		unmatched,
		unnamedGlyphs: byCharacter.size - used.size,
	};
}
