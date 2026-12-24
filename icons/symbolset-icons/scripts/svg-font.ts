/** One glyph of an SVG font. */
export interface FontGlyph {
	/** The character the glyph is drawn for (`unicode` attribute, entities decoded). `undefined` when it has none. */
	unicode: string | undefined;
	/** The glyph's advance width in font units, or the font's default. */
	advance: number;
	/** The outline, in font units with the y axis pointing up. Empty for a blank glyph. */
	d: string;
}

/** An SVG font, read. */
export interface SvgFont {
	/** The em square in font units (`units-per-em`). */
	unitsPerEm: number;
	/** The distance from the baseline to the top of the line (`ascent`). */
	ascent: number;
	/** The distance from the baseline to the bottom of the line (`descent`, negative). */
	descent: number;
	/** Every glyph, in file order. */
	glyphs: FontGlyph[];
}

const ENTITIES: Record<string, string> = { amp: "&", apos: "'", gt: ">", lt: "<", quot: '"' };

/** Decodes the XML entities an attribute value may hold: the five named ones and numeric references. */
export function decodeEntities(value: string): string {
	return value.replace(
		/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi,
		(match, hex?: string, dec?: string, name?: string) => {
			if (hex !== undefined) {
				return String.fromCodePoint(Number.parseInt(hex, 16));
			}

			if (dec !== undefined) {
				return String.fromCodePoint(Number(dec));
			}

			return ENTITIES[(name as string).toLowerCase()] ?? match;
		}
	);
}

/** Reads the attributes of one tag into a map (values are entity-decoded). */
function readAttributes(tag: string): Map<string, string> {
	const attributes = new Map<string, string>();

	for (const match of tag.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)) {
		attributes.set(match[1]!, decodeEntities(match[2]!));
	}

	return attributes;
}

/**
 * Reads an SVG font: its metrics and its glyphs. `<missing-glyph>` is not a glyph a name can point at, so it is left out.
 *
 * @throws when the file holds no `<font-face>` with `units-per-em`.
 */
export function parseSvgFont(svg: string): SvgFont {
	const face = /<font-face\b[^>]*>/.exec(svg);
	const fontTag = /<font(?=[\s>])[^>]*>/.exec(svg);
	const faceAttributes = readAttributes(face?.[0] ?? "");
	const unitsPerEm = Number(faceAttributes.get("units-per-em"));

	if (!Number.isFinite(unitsPerEm) || unitsPerEm <= 0) {
		throw new Error("The SVG font has no <font-face units-per-em>.");
	}

	const defaultAdvance = Number(readAttributes(fontTag?.[0] ?? "").get("horiz-adv-x") ?? unitsPerEm);
	const glyphs: FontGlyph[] = [];

	for (const match of svg.matchAll(/<glyph\b[^>]*?\/?>/gs)) {
		const attributes = readAttributes(match[0]);
		const advance = attributes.get("horiz-adv-x");

		glyphs.push({
			advance: advance === undefined ? defaultAdvance : Number(advance),
			// A path may wrap across lines; the grammar treats a line break as a space.
			d: (attributes.get("d") ?? "").replace(/\s+/g, " ").trim(),
			unicode: attributes.get("unicode"),
		});
	}

	return {
		ascent: Number(faceAttributes.get("ascent") ?? unitsPerEm),
		descent: Number(faceAttributes.get("descent") ?? 0),
		glyphs,
		unitsPerEm,
	};
}
