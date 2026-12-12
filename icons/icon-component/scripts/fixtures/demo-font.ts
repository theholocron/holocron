import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * A tiny synthetic icon font drawn for this package's tests: four icons on a 1024 em, in the layout of a Symbolset
 * download (`ss-demo/webfonts/ss-demo.{svg,css}`). It is not a Symbolset font and holds nothing of theirs, so it can be
 * committed. It exercises what the generator has to get right:
 *
 * - `box`: relative commands, and a flip of the y axis (it fills y 100 to 900 of the font).
 * - `arrow`: an absolute `L`, whose tip is the highest point of the font.
 * - `dot`: elliptical arcs, which mirror their sweep when the axis flips.
 * - `wave`: quadratic curves (`q`, `t`), a path wrapped over lines, and a stylesheet that writes the private-use twin
 *   (`U+F30A`) of the astral character the font holds (`U+1F30A`).
 * - `square`: a legacy class for the character `box` already names (an alias), and `ghost`, a class no glyph answers to.
 * - a glyph for the letter `a` and an empty glyph, which no class names.
 */
export const DEMO_SVG = `<?xml version="1.0" standalone="no"?>
<svg xmlns="http://www.w3.org/2000/svg">
<metadata>A tiny synthetic font drawn for this package's tests. It is not a Symbolset font.</metadata>
<defs>
<font id="SSDemo" horiz-adv-x="1024">
<font-face font-family="SS Demo" units-per-em="1024" ascent="1088" descent="-320" />
<missing-glyph d="M0 1024h1024v-1024h-1024v1024z" />
<glyph unicode="a" horiz-adv-x="600" d="M50 0h500v700h-500z" />
<glyph unicode="&#xe000;" d="M100 100h800v800h-800z" />
<glyph unicode="&#xe001;" d="M512 900L100 100h824z" />
<glyph unicode="&#xe002;" d="M512 800A300 300 0 1 1 512 200A300 300 0 1 1 512 800z" />
<glyph unicode="&#x1f30a;" d="M100 500
q200 400 400 0
t400 0v-300h-800z" />
<glyph unicode="&#xe004;" />
</font>
</defs>
</svg>
`;

const rule = (name: string, character: string) => `.ss-${name}:before,.ss-${name}.right:after{content:'${character}'}`;

/** The stylesheet that names the demo font's characters. */
export const DEMO_CSS = `@charset "UTF-8";

/* A tiny synthetic stylesheet drawn for this package's tests. It is not a Symbolset stylesheet. */

${[rule("box", ""), rule("arrow", ""), rule("dot", ""), rule("wave", ""), rule("ghost", "")].join("")}

/* Legacy classes */
${rule("square", "")}
`;

/** Writes the demo font under `folder` as a Symbolset download lays a set out, ready to hand to `generate` as its source. */
export async function writeDemoSource(folder: string): Promise<void> {
	const webfonts = join(folder, "ss-demo", "webfonts");

	await mkdir(webfonts, { recursive: true });
	await writeFile(join(webfonts, "ss-demo.svg"), DEMO_SVG);
	await writeFile(join(webfonts, "ss-demo.css"), DEMO_CSS);
}
