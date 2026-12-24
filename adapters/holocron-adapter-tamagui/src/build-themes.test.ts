import { defaultConfig } from "@tamagui/config/v5";
import { DEFAULT_THEME } from "@theholocron/design-tokens";
import { ALL_THEME_PACKS } from "@theholocron/design-tokens/packs";
import { describe, expect, it } from "vitest";

import { buildThemes, themeName } from "./build-themes";
import { paletteToSlots } from "./slots";

const base = { dark: { shadowColor: "#000", keep: "dark" }, light: { shadowColor: "#000", keep: "light" } };

describe("buildThemes", () => {
	const themes = buildThemes(DEFAULT_THEME, base);

	it("makes a base theme and six sub-themes for each scheme", () => {
		expect(Object.keys(themes).sort()).toEqual([
			"dark",
			"dark_brand",
			"dark_danger",
			"dark_dangerText",
			"dark_primary",
			"dark_primaryText",
			"dark_success",
			"light",
			"light_brand",
			"light_danger",
			"light_dangerText",
			"light_primary",
			"light_primaryText",
			"light_success",
		]);
	});

	it("fills the base theme from the palette", () => {
		expect(themes.light.background).toBe(DEFAULT_THEME.light.background);
		expect(themes.light.color).toBe(DEFAULT_THEME.light.foreground);
		expect(themes.dark.borderColor).toBe(DEFAULT_THEME.dark.border);
	});

	it("fills a sub-theme with its colour and the contrast text", () => {
		expect(themes.light_danger.background).toBe(DEFAULT_THEME.light.danger);
		expect(themes.light_danger.color).toBe(DEFAULT_THEME.light.contrast);
		expect(themes.dark_success.background).toBe(DEFAULT_THEME.dark.success);
		expect(themes.light_primary.background).toBe(DEFAULT_THEME.light.primary);
	});

	it("fills a text sub-theme with the colour as text on the page background", () => {
		expect(themes.light_dangerText.color).toBe(DEFAULT_THEME.light.danger);
		expect(themes.light_dangerText.background).toBe(DEFAULT_THEME.light.background);
		expect(themes.dark_primaryText.color).toBe(DEFAULT_THEME.dark.primary);
	});

	it("keeps the other keys of the base themes", () => {
		expect(themes.light.keep).toBe("light");
		expect(themes.dark_primary.keep).toBe("dark");
	});

	it("also writes each camelCase key in kebab-case", () => {
		expect(themes.light["border-color"]).toBe(themes.light.borderColor);
		expect(themes.light["background-hover"]).toBe(themes.light.backgroundHover);
	});
});

describe("themeName", () => {
	it("puts the colour mode first and the id after it", () => {
		expect(themeName("light", "winter-holidays")).toBe("light_winter-holidays");
		expect(themeName("dark", "default")).toBe("dark_default");
	});
});

describe("buildThemes with a list of schemes", () => {
	const themes = buildThemes(ALL_THEME_PACKS, base);
	const SUB_THEMES = ["", "_brand", "_danger", "_dangerText", "_primary", "_primaryText", "_success"];

	it("makes a light and a dark theme, and the sub-themes of each, for every scheme", () => {
		const expected = ALL_THEME_PACKS.flatMap((pack) =>
			["light", "dark"].flatMap((mode) => SUB_THEMES.map((sub) => `${mode}_${pack.id}${sub}`))
		);

		expect(Object.keys(themes).sort()).toEqual(expected.sort());
		expect(ALL_THEME_PACKS).toHaveLength(47);
	});

	it("names no theme with a second underscore in a scheme's id", () => {
		for (const pack of ALL_THEME_PACKS) {
			expect(pack.id).not.toContain("_");
		}
	});

	it("lays the palette's slots over the base theme", () => {
		const pack = ALL_THEME_PACKS.find((candidate) => candidate.id === "halloween")!;
		const theme = themes["light_halloween"]!;

		expect(theme).toMatchObject(paletteToSlots(pack.light));
		expect(theme.keep).toBe("light");
		expect(themes["dark_halloween"]!.keep).toBe("dark");
		expect(themes["dark_halloween"]!.background).toBe(pack.dark.background);
	});

	it("fills the sub-themes from the scheme's own colours", () => {
		const pack = ALL_THEME_PACKS.find((candidate) => candidate.id === "ocean")!;

		expect(themes["light_ocean_primary"]!.background).toBe(pack.light.primary);
		expect(themes["light_ocean_primary"]!.color).toBe(pack.light.contrast);
		expect(themes["dark_ocean_danger"]!.background).toBe(pack.dark.danger);
		expect(themes["light_ocean_primaryText"]!.color).toBe(pack.light.primary);
	});

	it("writes the kebab-case keys too", () => {
		expect(themes["light_ocean"]!["border-color"]).toBe(themes["light_ocean"]!.borderColor);
	});

	it("takes Tamagui's own themes as the base when none is given", () => {
		const own = buildThemes([DEFAULT_THEME]);

		expect(own["light_default"]!.keep).toBeUndefined();
		for (const key of Object.keys(defaultConfig.themes.light)) {
			expect(own["light_default"]).toHaveProperty(key);
		}
	});

	it("makes nothing from no schemes", () => {
		expect(buildThemes([])).toEqual({});
	});
});
