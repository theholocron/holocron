import { DEFAULT_THEME } from "@theholocron/design-tokens";
import { describe, expect, it } from "vitest";

import { paletteToSlots, themeCssVars } from "./slots";

const light = DEFAULT_THEME.light;

describe("paletteToSlots", () => {
	const slots = paletteToSlots(light);

	it("maps the palette to Tamagui slot names", () => {
		expect(slots.background).toBe(light.background);
		expect(slots.color).toBe(light.foreground);
		expect(slots.accentBackground).toBe(light.accent);
		expect(slots.backgroundStrong).toBe(light.muted);
	});

	it("blends the states from the background and the foreground", () => {
		// Pinned values: the same maths as the Rando themes this came from, so a scheme looks the same after the move.
		const palette = { ...light, background: "#000000", foreground: "#FFFFFF", border: "#FFFFFF" };
		const pinned = paletteToSlots(palette);

		expect(pinned.backgroundHover).toBe("#0A0A0A");
		expect(pinned.backgroundPress).toBe("#141414");
		expect(pinned.colorPress).toBe("#A6A6A6");
		expect(pinned.borderColor).toBe("#333333");
		expect(pinned.placeholderColor).toBe("#808080");
		expect(pinned.backgroundTransparent).toBe("#00000000");
	});

	it("picks the readable text colour on the accent", () => {
		expect(
			paletteToSlots({ ...light, accent: "#000000", background: "#FFFFFF", foreground: "#111111" }).accentColor
		).toBe("#FFFFFF");
		expect(
			paletteToSlots({ ...light, accent: "#FFFFFF", background: "#FFFFFF", foreground: "#111111" }).accentColor
		).toBe("#111111");
	});

	it("fills the twelve-step scale from background to foreground", () => {
		expect(slots.color1).toBe(slots.background);
		expect(slots.color2).toBe(light.muted);
		expect(slots.color12).toMatch(/^#[0-9A-F]{6}$/);
		for (let step = 1; step <= 12; step++) {
			expect(slots[`color${step}`]).toMatch(/^#[0-9A-F]{6}$/i);
		}
	});
});

describe("themeCssVars", () => {
	it("makes one custom property for every slot", () => {
		const vars = themeCssVars(light);

		expect(Object.keys(vars)).toEqual(Object.keys(paletteToSlots(light)).map((slot) => `--${slot}`));
		expect(vars["--background"]).toBe(light.background);
		expect(vars["--color"]).toBe(light.foreground);
	});
});
