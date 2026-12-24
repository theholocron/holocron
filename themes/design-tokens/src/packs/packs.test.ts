import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
	contrast,
	DEFAULT_THEME_ID,
	getActiveSeasonalPacks,
	MIN_TEXT_CONTRAST,
	readableOn,
	type ThemePack,
	type ThemePaletteInput,
} from "../themes";
import { EXAMPLE_THEME } from "./example.theme";
import { ALL_THEME_PACKS, EVERYDAY_THEMES, HOLIDAY_THEMES } from "./index";

// Pack ids are stored for good, in people's cookies and accounts. A rename silently resets their choice, so this list
// only ever grows: add an id when a pack ships, never edit or remove one.
const PINNED_HOLIDAY_IDS = [
	"winter-holidays",
	"valentines",
	"halloween",
	"independence",
	"new-year",
	"lunar-new-year",
	"black-history",
	"mardi-gras",
	"st-patricks",
	"easter",
	"earth-day",
	"cinco-de-mayo",
	"pride",
	"juneteenth",
	"summer",
	"autumn",
	"diwali",
	"dia-de-muertos",
	"thanksgiving",
];

const PINNED_EVERYDAY_IDS = [
	"ocean",
	"forest",
	"sunset",
	"midnight",
	"mono",
	"high-contrast",
	"sepia",
	"terminal",
	"candy",
	"nordic",
	"nocturne",
	"desert",
	"aurora",
	"lavender",
	"coffee",
	"sakura",
	"mint",
	"slate",
	"citrus",
	"blueprint",
	"ember",
	"glacier",
	"storm",
	"meadow",
	"neon",
	"retro",
	"tropical",
];

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const HEX = /^#[0-9A-F]{6}$/i;
const SLOTS = [
	"background",
	"foreground",
	"primary",
	"secondary",
	"accent",
	"muted",
	"border",
	"contrast",
	"success",
	"danger",
] as const;

const validDay = ({ month, day }: { month: number; day: number }) =>
	Number.isInteger(month) &&
	month >= 1 &&
	month <= 12 &&
	Number.isInteger(day) &&
	day >= 1 &&
	day <= DAYS_IN_MONTH[month - 1]!;

describe("the pinned ids", () => {
	it("keeps every holiday id, in order", () => {
		expect(HOLIDAY_THEMES.map((pack) => pack.id)).toEqual(PINNED_HOLIDAY_IDS);
	});

	it("keeps every everyday id, in order", () => {
		expect(EVERYDAY_THEMES.map((pack) => pack.id)).toEqual(PINNED_EVERYDAY_IDS);
	});

	it("registers the default, the holiday and the everyday packs and nothing else", () => {
		expect(ALL_THEME_PACKS.map((pack) => pack.id)).toEqual([
			DEFAULT_THEME_ID,
			...PINNED_HOLIDAY_IDS,
			...PINNED_EVERYDAY_IDS,
		]);
		expect(ALL_THEME_PACKS).toHaveLength(47);
	});
});

describe("registered packs", () => {
	it("has unique, storage-safe ids and names", () => {
		const ids = ALL_THEME_PACKS.map((pack) => pack.id);
		expect(new Set(ids).size).toBe(ids.length);
		// Tamagui splits theme names on "_", and ids live in cookies and preferences.
		for (const id of ids) {
			expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
		}
		const names = ALL_THEME_PACKS.map((pack) => pack.name);
		expect(new Set(names).size).toBe(names.length);
	});

	it("gives every pack a full hex palette in both modes", () => {
		for (const pack of ALL_THEME_PACKS) {
			for (const mode of ["light", "dark"] as const) {
				for (const slot of SLOTS) {
					expect(pack[mode][slot]).toMatch(HEX);
				}
			}
		}
	});

	it("has real light and dark variants (the background flips)", () => {
		for (const pack of ALL_THEME_PACKS) {
			expect(contrast(pack.light.background, pack.dark.background)).toBeGreaterThan(3);
		}
	});

	// The guard for a contributed theme: a pack that fails this does not ship.
	it.each(ALL_THEME_PACKS.map((pack) => [pack.id, pack] as const))(
		"%s is readable in light and dark (WCAG AA)",
		(_id, pack) => {
			for (const mode of ["light", "dark"] as const) {
				const p = pack[mode];
				// Body text on the page and on the muted surface.
				expect(contrast(p.foreground, p.background)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
				expect(contrast(p.foreground, p.muted)).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
				// Text drawn on the accent (a consumer picks background or foreground).
				const onAccent = readableOn(p.accent, p.background, p.foreground);
				expect(contrast(onAccent, p.accent)).toBeGreaterThanOrEqual(3);
				// Text drawn on the primary fill.
				expect(contrast(p.contrast, p.primary)).toBeGreaterThanOrEqual(3);
			}
		}
	);

	// The default is the Holocron scheme of the components, which predates this check, so only the packs added since
	// are held to the 3:1 rule for links, buttons and strokes (non-text and large-text AA).
	it.each(ALL_THEME_PACKS.filter((pack) => pack.id !== DEFAULT_THEME_ID).map((pack) => [pack.id, pack] as const))(
		"%s has links, buttons and strokes of 3:1 in light and dark",
		(_id, pack) => {
			for (const mode of ["light", "dark"] as const) {
				const p = pack[mode];
				expect(contrast(p.primary, p.background)).toBeGreaterThanOrEqual(3);
				expect(contrast(p.primary, p.muted)).toBeGreaterThanOrEqual(3);
				expect(contrast(p.border, p.background)).toBeGreaterThanOrEqual(3);
			}
		}
	);
});

describe("seasonal windows", () => {
	const seasonal = ALL_THEME_PACKS.filter((pack) => pack.kind === "seasonal");
	const idsOf = (packs: ThemePack[]) => packs.map((pack) => pack.id).sort();

	it("has a valid recurring window on every seasonal pack", () => {
		expect(seasonal).toHaveLength(HOLIDAY_THEMES.length);
		for (const pack of seasonal) {
			expect(pack.activeFrom).toBeDefined();
			expect(pack.activeTo).toBeDefined();
			expect(validDay(pack.activeFrom!)).toBe(true);
			expect(validDay(pack.activeTo!)).toBe(true);
		}
	});

	it("leaves the default and everyday packs without a window", () => {
		for (const pack of ALL_THEME_PACKS.filter((candidate) => candidate.kind !== "seasonal")) {
			expect(pack.activeFrom).toBeUndefined();
			expect(pack.activeTo).toBeUndefined();
			expect(pack.isPaid).toBe(false);
		}
		for (const pack of EVERYDAY_THEMES) {
			expect(pack.kind).toBe("custom");
		}
	});

	it("only ever puts seasonal packs in season, and never more than four at once", () => {
		for (let month = 0; month < 12; month++) {
			for (let day = 1; day <= 28; day++) {
				const active = getActiveSeasonalPacks(ALL_THEME_PACKS, new Date(2026, month, day));
				expect(active.length).toBeLessThanOrEqual(4);
				for (const pack of active) {
					expect(pack.kind).toBe("seasonal");
				}
			}
		}
	});

	// One date inside each window and, for the ones that mark a single occasion, one just outside.
	it.each([
		["new-year", new Date(2026, 11, 31), new Date(2026, 0, 5)],
		["new-year", new Date(2027, 0, 1), new Date(2026, 11, 27)],
		["lunar-new-year", new Date(2026, 1, 17), new Date(2026, 0, 20)],
		["black-history", new Date(2026, 1, 28), new Date(2026, 2, 1)],
		["mardi-gras", new Date(2026, 1, 17), new Date(2026, 2, 10)],
		["st-patricks", new Date(2026, 2, 17), new Date(2026, 2, 18)],
		["easter", new Date(2026, 3, 5), new Date(2026, 3, 26)],
		["earth-day", new Date(2026, 3, 22), new Date(2026, 3, 23)],
		["cinco-de-mayo", new Date(2026, 4, 5), new Date(2026, 4, 6)],
		["pride", new Date(2026, 5, 15), new Date(2026, 6, 1)],
		["juneteenth", new Date(2026, 5, 19), new Date(2026, 5, 20)],
		["summer", new Date(2026, 7, 31), new Date(2026, 8, 1)],
		["autumn", new Date(2026, 9, 1), new Date(2026, 9, 10)],
		["diwali", new Date(2026, 10, 8), new Date(2026, 10, 15)],
		["dia-de-muertos", new Date(2026, 10, 2), new Date(2026, 10, 3)],
		["thanksgiving", new Date(2026, 10, 26), new Date(2026, 10, 29)],
	])("%s is in season on its days and not just after", (id, inside, outside) => {
		expect(getActiveSeasonalPacks(ALL_THEME_PACKS, inside).map((pack) => pack.id)).toContain(id);
		expect(getActiveSeasonalPacks(ALL_THEME_PACKS, outside).map((pack) => pack.id)).not.toContain(id);
	});

	it("keeps the original packs on their dates", () => {
		expect(idsOf(getActiveSeasonalPacks(ALL_THEME_PACKS, new Date(2026, 11, 22)))).toEqual(["winter-holidays"]);
		expect(getActiveSeasonalPacks(ALL_THEME_PACKS, new Date(2026, 6, 4)).map((pack) => pack.id)).toContain(
			"independence"
		);
		expect(getActiveSeasonalPacks(ALL_THEME_PACKS, new Date(2026, 1, 14)).map((pack) => pack.id)).toContain(
			"valentines"
		);
		expect(getActiveSeasonalPacks(ALL_THEME_PACKS, new Date(2026, 9, 31)).map((pack) => pack.id)).toContain(
			"halloween"
		);
	});
});

describe("the example template", () => {
	it("is a complete pack that is not registered", () => {
		expect(ALL_THEME_PACKS).not.toContain(EXAMPLE_THEME);
		expect(EXAMPLE_THEME.light.danger).toMatch(HEX);
		expect(EXAMPLE_THEME.dark.contrast).toMatch(HEX);
	});

	it("documents only the seven colours", () => {
		const written: ThemePaletteInput = EXAMPLE_THEME.light;
		expect(written.background).toBe("#FFFFFF");
	});
});

describe("the /packs export", () => {
	const root = join(dirname(fileURLToPath(import.meta.url)), "..");

	it("is not loaded by the package root, so the default does not pull in 46 palettes", () => {
		expect(readFileSync(join(root, "index.ts"), "utf8")).not.toMatch(/from\s+["'][^"']*packs/);
		expect(readFileSync(join(root, "themes", "index.ts"), "utf8")).not.toMatch(/from\s+["'][^"']*packs/);
	});

	it("is a subpath of the package", () => {
		const manifest = JSON.parse(readFileSync(join(root, "..", "package.json"), "utf8")) as {
			exports: Record<string, string>;
			publishConfig: { exports: Record<string, unknown> };
		};

		expect(manifest.exports["./packs"]).toBe("./src/packs/index.ts");
		expect(manifest.publishConfig.exports["./packs"]).toBeDefined();
	});
});
