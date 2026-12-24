import { describe, expect, it } from "vitest";

import { definePack } from "./define";
import { getActiveSeasonalPacks, isWithinSeasonalWindow } from "./seasons";
import type { ThemePack } from "./theme.type";

const palette = {
	background: "#000000",
	foreground: "#ffffff",
	primary: "#000000",
	secondary: "#000000",
	accent: "#000000",
	muted: "#000000",
	border: "#000000",
};

const makePack = (overrides: Partial<ThemePack> = {}): ThemePack => ({
	...definePack({ id: "test-pack", name: "Test Pack", light: palette, dark: palette }),
	kind: "seasonal",
	activeFrom: { month: 7, day: 1 },
	activeTo: { month: 8, day: 31 },
	...overrides,
});

describe("getActiveSeasonalPacks", () => {
	const summerPack = makePack({ id: "summer", activeFrom: { month: 6, day: 1 }, activeTo: { month: 8, day: 31 } });
	const winterPack = makePack({ id: "winter", activeFrom: { month: 12, day: 15 }, activeTo: { month: 1, day: 5 } });
	const withoutFrom = makePack({ id: "no-from", activeFrom: undefined });
	const withoutTo = makePack({ id: "no-to", activeTo: undefined });
	const alwaysOn = makePack({ id: "always-on", kind: "default" });
	const allPacks = [summerPack, winterPack, withoutFrom, withoutTo, alwaysOn];

	it("returns seasonal packs within their window", () => {
		const active = getActiveSeasonalPacks(allPacks, new Date(2026, 6, 4));

		expect(active).toContain(summerPack);
		expect(active).not.toContain(winterPack);
	});

	it("handles year-wrapping windows on both halves", () => {
		expect(getActiveSeasonalPacks(allPacks, new Date(2026, 11, 31))).toContain(winterPack);
		expect(getActiveSeasonalPacks(allPacks, new Date(2027, 0, 1))).toContain(winterPack);
	});

	it("ignores non-seasonal packs", () => {
		expect(getActiveSeasonalPacks(allPacks, new Date(2026, 6, 4))).not.toContain(alwaysOn);
	});

	it("ignores seasonal packs missing activeFrom or activeTo", () => {
		const active = getActiveSeasonalPacks(allPacks, new Date(2026, 6, 4));

		expect(active).not.toContain(withoutFrom);
		expect(active).not.toContain(withoutTo);
	});

	it("returns nothing when no pack is in window", () => {
		expect(getActiveSeasonalPacks(allPacks, new Date(2026, 1, 15))).toHaveLength(0);
	});
});

describe("isWithinSeasonalWindow", () => {
	describe("a normal window", () => {
		const from = { month: 7, day: 1 };
		const to = { month: 8, day: 31 };

		it.each([
			["the start", 7, 1, true],
			["the end", 8, 31, true],
			["before it", 6, 30, false],
			["after it", 9, 1, false],
		])("is %s: %i/%i is %s", (_where, month, day, expected) => {
			expect(isWithinSeasonalWindow(from, to, month, day)).toBe(expected);
		});
	});

	describe("a window that wraps the new year", () => {
		const from = { month: 12, day: 15 };
		const to = { month: 1, day: 5 };

		it.each([
			["the from side", 12, 20, true],
			["the to side", 1, 3, true],
			["the middle of the year", 6, 15, false],
		])("is %s: %i/%i is %s", (_where, month, day, expected) => {
			expect(isWithinSeasonalWindow(from, to, month, day)).toBe(expected);
		});
	});
});
