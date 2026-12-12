import type { ThemePack, ThemePalette } from "@theholocron/design-tokens";

/** The names of the themes {@link buildThemes} makes. */
export type ThemeName =
	`${"dark" | "light"}${"" | "_danger" | "_brand" | "_dangerText" | "_primary" | "_primaryText" | "_success"}`;

/** A Tamagui theme: its keys and their colours. */
export type TamaguiTheme = Record<string, string>;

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

/** One scheme's base theme and its `primary`, `success` and `danger` sub-themes, filled from a palette, and the `primaryText` and `dangerText` ones. */
function schemeThemes(
	scheme: "dark" | "light",
	palette: ThemePalette,
	base: TamaguiTheme
): Record<string, TamaguiTheme> {
	const filled = (fill: string) =>
		withKebabKeys({ ...base, ...controlColors(fill, palette.contrast, fill, palette.muted) });

	// Text in the colour on the page's own background: for a quiet button or a link, where a filled theme's contrast
	// text would be invisible.
	const text = (ink: string) =>
		withKebabKeys({ ...base, ...controlColors(palette.background, ink, palette.border, palette.muted) });

	return {
		[scheme]: withKebabKeys({
			...base,
			...controlColors(palette.background, palette.foreground, palette.border, palette.muted),
			backgroundHover: palette.muted,
		}),
		[`${scheme}_primary`]: filled(palette.primary),
		[`${scheme}_success`]: filled(palette.success),
		[`${scheme}_danger`]: filled(palette.danger),
		// Tamagui's own controls (a checked checkbox, a switch) switch to a theme named `brand`.
		[`${scheme}_brand`]: filled(palette.primary),
		[`${scheme}_primaryText`]: text(palette.primary),
		[`${scheme}_dangerText`]: text(palette.danger),
	};
}

/**
 * Turns a colour scheme into the `themes` of `createTamagui`: `light` and `dark`, and for each a `primary`, `success`
 * and `danger` sub-theme (a filled control in that colour, with the palette's `contrast` text on it), and a `primaryText` and a `dangerText`
 * sub-theme (the colour as text on the page background, for quiet buttons and links).
 *
 * @param pack - The colour scheme.
 * @param baseThemes - The themes whose other keys (the colour ramps, the shadows) are kept: Tamagui's own `light` and
 * `dark`.
 * @returns The themes, keyed by Tamagui theme name.
 */
export function buildThemes(
	pack: ThemePack,
	baseThemes: { dark: TamaguiTheme; light: TamaguiTheme }
): Record<ThemeName, TamaguiTheme> {
	return {
		...schemeThemes("light", pack.light, baseThemes.light),
		...schemeThemes("dark", pack.dark, baseThemes.dark),
	} as Record<ThemeName, TamaguiTheme>;
}
