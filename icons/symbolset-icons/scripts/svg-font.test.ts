import { describe, expect, it } from "vitest";

import { decodeEntities, parseSvgFont } from "./svg-font.ts";

describe("decodeEntities", () => {
	it("decodes numeric references, astral ones too, and the named five", () => {
		expect(decodeEntities("&#xe000;&#57344;&#x1f50e;")).toBe("\u{1f50e}");
		expect(decodeEntities("&amp;&lt;&gt;&quot;&apos;")).toBe("&<>\"'");
	});

	it("leaves an entity it does not know", () => {
		expect(decodeEntities("&nbsp;")).toBe("&nbsp;");
	});
});

describe("parseSvgFont", () => {
	const svg = `<svg><defs><font id="F" horiz-adv-x="500">
<font-face font-family="F" units-per-em="1000" ascent="900" descent="-100" />
<missing-glyph d="M0 0h1z" />
<glyph unicode="a" horiz-adv-x="300" d="M0 0
h5z" />
<glyph unicode="&#xe000;" d="M1 1z"/>
<glyph horiz-adv-x="200" />
</font></defs></svg>`;

	it("reads the metrics", () => {
		expect(parseSvgFont(svg)).toMatchObject({ ascent: 900, descent: -100, unitsPerEm: 1000 });
	});

	it("reads the glyphs but not the missing glyph", () => {
		expect(parseSvgFont(svg).glyphs).toEqual([
			{ advance: 300, d: "M0 0 h5z", unicode: "a" },
			{ advance: 500, d: "M1 1z", unicode: "" },
			{ advance: 200, d: "", unicode: undefined },
		]);
	});

	it("uses the em square when the font gives no default advance and no ascent", () => {
		const bare = '<font><font-face units-per-em="2048" /><glyph unicode="b" d="M0 0z"/></font>';

		expect(parseSvgFont(bare)).toMatchObject({ ascent: 2048, descent: 0, glyphs: [{ advance: 2048 }] });
	});

	it("reads a font with no <font> element around its glyphs", () => {
		expect(parseSvgFont('<font-face units-per-em="500"/>')).toMatchObject({ glyphs: [], unitsPerEm: 500 });
	});

	it("throws when there are no metrics", () => {
		expect(() => parseSvgFont("<svg/>")).toThrow(/units-per-em/);
	});
});
