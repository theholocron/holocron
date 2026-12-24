import { describe, expect, it } from "vitest";

import { contrast, hexToRgb, hslToHex, luminance, mix, readableOn, rgbToHex } from "./color";

describe("colour helpers", () => {
	it("round-trips hex and expands shorthand", () => {
		expect(rgbToHex(hexToRgb("#1a2b3c"))).toBe("#1A2B3C");
		expect(hexToRgb("#fff")).toEqual([255, 255, 255]);
	});

	it("rejects anything that is not hex", () => {
		expect(() => hexToRgb("red")).toThrow(/Not a hex colour/);
	});

	it("mixes linearly and clamps the amount", () => {
		expect(mix("#000000", "#FFFFFF", 0)).toBe("#000000");
		expect(mix("#000000", "#FFFFFF", 1)).toBe("#FFFFFF");
		expect(mix("#000000", "#FFFFFF", 0.5)).toBe("#808080");
		expect(mix("#000000", "#FFFFFF", 9)).toBe("#FFFFFF");
	});

	it("converts HSL across every hue sector", () => {
		expect(hslToHex(0, 1, 0.5)).toBe("#FF0000");
		expect(hslToHex(60, 1, 0.5)).toBe("#FFFF00");
		expect(hslToHex(120, 1, 0.5)).toBe("#00FF00");
		expect(hslToHex(180, 1, 0.5)).toBe("#00FFFF");
		expect(hslToHex(240, 1, 0.5)).toBe("#0000FF");
		expect(hslToHex(300, 1, 0.5)).toBe("#FF00FF");
		expect(hslToHex(-60, 1, 0.5)).toBe("#FF00FF");
	});

	it("computes WCAG contrast", () => {
		expect(luminance("#000000")).toBe(0);
		expect(contrast("#000000", "#FFFFFF")).toBeCloseTo(21, 0);
		expect(contrast("#777777", "#777777")).toBe(1);
	});

	it("picks the more readable candidate", () => {
		expect(readableOn("#000000", "#222222", "#EEEEEE")).toBe("#EEEEEE");
		expect(readableOn("#FFFFFF", "#222222", "#EEEEEE")).toBe("#222222");
	});
});
