import { defaultConfig } from "@tamagui/config/v5";
import type { ThemePack, ThemePalette } from "@theholocron/design-tokens";

import { paletteToSlots } from "./slots";

/** The names of the themes {@link buildThemes} makes for one scheme. */
export type ThemeName =
	`${"dark" | "light"}${"" | "_danger" | "_brand" | "_dangerText" | "_primary" | "_primaryText" | "_success"}`;

/** A Tamagui theme: its keys and their colours. */
export type TamaguiTheme = Record<string, string>;

/** The two Tamagui themes whose other keys (the colour ramps, the shadows) a scheme's themes keep. */
export interface BaseThemes {
	/** Tamagui's own `dark` theme. */
	dark: TamaguiTheme;
	/** Tamagui's own `light` theme. */
	light: TamaguiTheme;
}

/** The colour mode of a theme. */
export type ColorMode = "dark" | "light";

/**
 * The name of a scheme's theme in a colour mode: `light_winter-holidays`. Tamagui reads the part after the first
 * underscore as a nested theme, so the id of a scheme has no underscore.
 *
 * @param mode - The colour mode.
 * @param packId - The identifier of the scheme.
 * @returns The Tamagui theme name.
 */
export function themeName(mode: ColorMode, packId: string): string {
	return `${mode}_${packId}`;
}

/** The colours a Tamagui control reads, and the palette entries that fill them. */
function controlColors(background: string, color: string, border: string, muted: string): TamaguiTheme {
	return {
		background,
		backgroundHover: background,
		backgroundPress: muted,
		backgroundFocus: muted,
		backgroundActive: background,
		color,
		colorHover: color,
		colorPress: color,
		colorFocus: color,
		borderColor: border,
		borderColorHover: border,
		borderColorPress: border,
		borderColorFocus: border,
		outlineColor: border,
		placeholderColor: border,
		shadowColor: border,
	};
}

/** Tamagui reads each key in its camelCase and its kebab-case spelling (`borderColor`, `border-color`). */
function withKebabKeys(theme: TamaguiTheme): TamaguiTheme {
	return Object.fromEntries(
		Object.entries(theme).flatMap(([key, value]) => {
			const kebab = key.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
			return kebab === key
				? [[key, value]]
				: [
						[key, value],
						[kebab, value],
					];
		})
	);
}

/**
 * One scheme's base theme and its `primary`, `success` and `danger` sub-themes, filled from a palette, and the
 * `primaryText` and `dangerText` ones.
 *
 * @param name - The name of the base theme: `light`, or `light_<id>` when the scheme is one of many.
 * @param palette - The palette.
 * @param base - The keys the sub-themes keep.
 * @param root - The base theme itself, when it is not made from the palette's control colours.
 */
function schemeThemes(
	name: string,
	palette: ThemePalette,
	base: TamaguiTheme,
	root?: TamaguiTheme
): Record<string, TamaguiTheme> {
	const filled = (fill: string) =>
		withKebabKeys({ ...base, ...controlColors(fill, palette.contrast, fill, palette.muted) });

	// Text in the colour on the page's own background: for a quiet button or a link, where a filled theme's contrast
	// text would be invisible.
	const text = (ink: string) =>
		withKebabKeys({ ...base, ...controlColors(palette.background, ink, palette.border, palette.muted) });

	return {
		[name]:
			root ??
			withKebabKeys({
				...base,
				...controlColors(palette.background, palette.foreground, palette.border, palette.muted),
				backgroundHover: palette.muted,
			}),
		[`${name}_primary`]: filled(palette.primary),
		[`${name}_success`]: filled(palette.success),
		[`${name}_danger`]: filled(palette.danger),
		// Tamagui's own controls (a checked checkbox, a switch) switch to a theme named `brand`.
		[`${name}_brand`]: filled(palette.primary),
		[`${name}_primaryText`]: text(palette.primary),
		[`${name}_dangerText`]: text(palette.danger),
	};
}

/**
 * Turns colour schemes into the `themes` of `createTamagui`.
 *
 * Given one scheme, it makes `light` and `dark`, and for each a `primary`, `success` and `danger` sub-theme (a filled
 * control in that colour, with the palette's `contrast` text on it), a `brand` one (what Tamagui's checked checkbox
 * switches to), and a `primaryText` and a `dangerText` sub-theme (the colour as text on the page background, for quiet
 * buttons and links).
 *
 * Given a list of schemes, it makes the same for every one, named after it: `light_<id>` and `dark_<id>` (see
 * {@link themeName}) with the sub-themes beneath, `light_<id>_primary` and so on. Each scheme's theme is Tamagui's own
 * with the palette's slots laid over it (see {@link paletteToSlots}), so whatever a scheme does not colour (shadows,
 * component states) stays sane. An app calls this with the schemes it offers and spreads the result into `themes`.
 *
 * @param pack - The colour scheme, or the list of them.
 * @param baseThemes - The themes whose other keys (the colour ramps, the shadows) are kept: Tamagui's own `light` and
 * `dark`. A list of schemes may leave it out, and Tamagui's v5 defaults are used.
 * @returns The themes, keyed by Tamagui theme name.
 */
export function buildThemes(pack: ThemePack, baseThemes: BaseThemes): Record<ThemeName, TamaguiTheme>;
export function buildThemes(packs: readonly ThemePack[], baseThemes?: BaseThemes): Record<string, TamaguiTheme>;
export function buildThemes(
	pack: ThemePack | readonly ThemePack[],
	baseThemes: BaseThemes = defaultConfig.themes
): Record<string, TamaguiTheme> {
	if (!Array.isArray(pack)) {
		const one = pack as ThemePack;
		return {
			...schemeThemes("light", one.light, baseThemes.light),
			...schemeThemes("dark", one.dark, baseThemes.dark),
		};
	}

	const themes: Record<string, TamaguiTheme> = {};
	for (const each of pack as readonly ThemePack[]) {
		for (const mode of ["light", "dark"] as const) {
			const root = withKebabKeys({ ...baseThemes[mode], ...paletteToSlots(each[mode]) });
			Object.assign(themes, schemeThemes(themeName(mode, each.id), each[mode], root, root));
		}
	}
	return themes;
}
