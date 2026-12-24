import { describe, expect, it } from "vitest";

import { contrast } from "./color";
import { generateThemePack, MIN_TEXT_CONTRAST, randomSeed } from "./generate";

describe("generateThemePack", () => {
	it("is deterministic for a seed and differs between seeds", () => {
		expect(generateThemePack("abc")).toEqual(generateThemePack("abc"));
		expect(generateThemePack("abc").light.accent).not.toBe(generateThemePack("abd").light.accent);
	});

	it("keeps text readable in both modes for many seeds", () => {
		for (let i = 0; i < 300; i++) {
			const pack = generateThemePack(`seed-${i}`);
			for (const palette of [pack.light, pack.dark]) {
				expect(contrast(palette.foreground, palette.background)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
				expect(contrast(palette.contrast, palette.primary)).toBeGreaterThanOrEqual(3);
			}
		}
	});

	it("produces a valid, underscore-free id and a custom pack with every colour", () => {
		const pack = generateThemePack("hello");

		expect(pack.id).toMatch(/^seed-[a-z0-9]+$/);
		expect(pack.kind).toBe("custom");
		expect(Object.keys(pack.light)).toHaveLength(10);
	});

	it("keeps the id and colours a seed gives, so a saved seed keeps its theme", () => {
		// `seed:hello` is stored in cookies and accounts; the id and the hue it maps to must not drift.
		const pack = generateThemePack("hello");
		expect([pack.id, pack.light.background, pack.light.accent, pack.dark.primary]).toEqual([
			"seed-m3bicr",
			"#F2F3F8",
			"#A4D156",
			"#879ADE",
		]);
	});
});

describe("randomSeed", () => {
	it("makes seeds from the random source", () => {
		expect(randomSeed(() => 0)).toBe("0");
		expect(randomSeed(() => 0.5)).toBe(randomSeed(() => 0.5));
	});

	it("uses Math.random by default", () => {
		expect(randomSeed()).toMatch(/^[a-z0-9]+$/);
	});
});
