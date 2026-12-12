import { describe, expect, it } from "vitest";

import { extractSet } from "./extract.ts";
import { DEMO_CSS, DEMO_SVG } from "./fixtures/demo-font.ts";

describe("extractSet", () => {
	const set = extractSet("demo", DEMO_SVG, DEMO_CSS);
	const outline = (name: string) => set.icons.find((icon) => icon.name === name)?.d;

	it("names the icons the stylesheet names, in its order", () => {
		expect(set.icons.map((icon) => icon.name)).toEqual(["box", "arrow", "dot", "wave"]);
		expect(set.id).toBe("demo");
		expect(set.unitsPerEm).toBe(1024);
	});

	it("scales a 1024 em to the 2048 square and turns it right way up", () => {
		// The font draws the box from y=100 to y=900 with y up: in the 2048 square that is 1848 down to 248.
		expect(outline("box")).toBe("M200 1848h1600v-1600h-1600z");
		// The arrow's tip is the highest point of the font (y=900), so it must be the smallest y in the square.
		expect(outline("arrow")).toBe("M1024 248L200 1848h1648z");
	});

	it("keeps the other commands: arcs, curves and a path that wraps lines", () => {
		expect(outline("dot")).toBe("M1024 448A600 600 0 1 0 1024 1648A600 600 0 1 0 1024 448z");
		expect(outline("wave")).toBe("M200 1048q400-800 800 0t800 0v600h-1600z");
	});

	it("finds a glyph by the private-use twin of an astral character", () => {
		// The stylesheet writes U+F30A and the font U+1F30A.
		expect(outline("wave")).toBeDefined();
	});

	it("records a later name for a glyph as an alias, not a second icon", () => {
		expect(set.aliases).toEqual({ square: "box" });
	});

	it("reports a name no glyph answers to, and the glyphs no name points at", () => {
		expect(set.unmatched).toEqual(["ghost"]);
		expect(set.unnamedGlyphs).toBe(1);
	});

	it("reports a name whose character is in no glyph and is not private-use", () => {
		const result = extractSet(
			"x",
			'<font><font-face units-per-em="2048"/></font>',
			".ss-a:before,.ss-a.right:after{content:'z'}"
		);

		expect(result.unmatched).toEqual(["a"]);
	});

	it("leaves a glyph a second stylesheet name for the same character alone", () => {
		const css2 = ".ss-a:before,.ss-a.right:after{content:'a'}.ss-a:before,.ss-a.right:after{content:'a'}";
		const svg2 = '<font><font-face units-per-em="2048"/><glyph unicode="a" d="M0 0h1z"/></font>';
		const result = extractSet("x", svg2, css2);

		expect(result.icons).toHaveLength(1);
		expect(result.aliases).toEqual({});
	});
});
