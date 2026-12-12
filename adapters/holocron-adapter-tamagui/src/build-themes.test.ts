import { DEFAULT_THEME } from "@theholocron/design-tokens";
import { describe, expect, it } from "vitest";

import { buildThemes } from "./build-themes";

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
