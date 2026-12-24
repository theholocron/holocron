import { describe, expect, it } from "vitest";

import { type BrandColors, contrastRatio, defineBrand, relativeLuminance } from "./index";

const light: BrandColors = {
	surface: { base: "#ffffff", subtle: "#f0f0f0" },
	ink: { primary: "#000000", muted: "#444444" },
	accent: { primary: "#0a5", secondary: "#a05" },
};
const dark: BrandColors = {
	surface: { base: "#000000", subtle: "#111111" },
	ink: { primary: "#ffffff", muted: "#cccccc" },
	accent: { primary: "#5f8", secondary: "#f8a" },
};

describe("contrastRatio", () => {
	it("is 21 for black on white and 1 for identical colours", () => {
		expect(contrastRatio("#000", "#fff")).toBeCloseTo(21, 5);
		expect(contrastRatio("#808080", "#808080")).toBe(1);
	});

	it("is symmetric and accepts short hex", () => {
		expect(contrastRatio("#fff", "#000000")).toBeCloseTo(contrastRatio("#000", "#ffffff"), 10);
	});

	it("rejects anything but #rgb and #rrggbb", () => {
		expect(() => relativeLuminance("red")).toThrow(/Invalid colour "red"/);
		expect(() => relativeLuminance("#12345")).toThrow(/Invalid colour/);
	});
});

describe("defineBrand", () => {
	it("returns the brand when every ink passes on every surface", () => {
		const brand = defineBrand({ light, dark });
		expect(brand.light).toBe(light);
		expect(brand.dark.ink.primary).toBe("#ffffff");
	});

	it("keeps extra roles in the type", () => {
		const withExtra = (colors: BrandColors) => ({ ...colors, ink: { ...colors.ink, extra: colors.ink.primary } });
		const brand = defineBrand({ light: withExtra(light), dark: withExtra(dark) });
		expect(brand.light.ink.extra).toBe("#000000");
	});

	it("throws naming the mode and the failing pair", () => {
		const bad = { ...light, ink: { ...light.ink, muted: "#cccccc" } };
		expect(() => defineBrand({ light: bad, dark })).toThrow(
			/light: ink\.muted \(#cccccc\) on surface\.base \(#ffffff\) has a contrast of 1\.6\d:1, below the WCAG AA minimum of 4\.5:1/
		);
	});

	it("checks the dark mode too", () => {
		const bad = { ...dark, surface: { ...dark.surface, subtle: "#eeeeee" } };
		expect(() => defineBrand({ light, dark: bad })).toThrow(/dark: ink\.primary \(#ffffff\) on surface\.subtle/);
	});

	it("accepts a pair exactly at the threshold", () => {
		// #767676 on white is 4.54:1, the lightest grey that passes AA.
		const edge = {
			...light,
			surface: { base: "#ffffff", subtle: "#ffffff" },
			ink: { primary: "#767676", muted: "#767676" },
		};
		expect(() => defineBrand({ light: edge, dark })).not.toThrow();
		const under = { ...light, ink: { primary: "#777777", muted: "#767676" } };
		expect(() => defineBrand({ light: under, dark })).toThrow(/ink\.primary \(#777777\)/);
	});
});
