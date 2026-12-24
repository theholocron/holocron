import { mix, readableOn, type ThemePalette } from "@theholocron/design-tokens";

/**
 * Maps a palette onto the slot names Tamagui's themes use (`background`, `colorPress`, `color1` to `color12`, ...). The
 * same map feeds the static `light_<id>` and `dark_<id>` themes of `buildThemes` and the CSS variables of
 * `themeCssVars`, so a scheme looks identical on either path.
 *
 * @param p - The palette.
 * @returns The slot names and their colours.
 */
export function paletteToSlots(p: ThemePalette): Record<string, string> {
	const { background: bg, foreground: fg } = p;
	const slots: Record<string, string> = {
		background: bg,
		backgroundHover: mix(bg, fg, 0.04),
		backgroundPress: mix(bg, fg, 0.08),
		backgroundFocus: mix(bg, fg, 0.06),
		backgroundStrong: p.muted,
		backgroundTransparent: `${bg}00`,
		color: fg,
		colorHover: mix(fg, bg, 0.1),
		colorPress: mix(fg, bg, 0.35), // secondary text, used as `$colorPress` across the app
		colorFocus: mix(fg, bg, 0.1),
		colorTransparent: `${fg}00`,
		borderColor: mix(bg, p.border, 0.2),
		borderColorHover: mix(bg, p.border, 0.3),
		borderColorPress: mix(bg, p.border, 0.4),
		borderColorFocus: mix(bg, p.border, 0.35),
		placeholderColor: mix(fg, bg, 0.5),
		accentBackground: p.accent,
		accentColor: readableOn(p.accent, bg, fg),
	};
	// color1 (lightest step) is the background, color12 the foreground, color2 the muted surface.
	for (let step = 1; step <= 12; step++) {
		slots[`color${step}`] = step === 1 ? bg : step === 2 ? p.muted : mix(p.muted, fg, (step - 2) / 10);
	}
	return slots;
}

/**
 * CSS custom properties that recolour a subtree to `palette`. Tamagui's web output reads `var(--<slot>)`, so this is
 * how a scheme that is not registered at build time (one generated from a seed) is applied: set it as the inline style
 * of a wrapper element.
 *
 * @param palette - The palette.
 * @returns The custom properties, `--background` and so on.
 */
export function themeCssVars(palette: ThemePalette): Record<string, string> {
	return Object.fromEntries(Object.entries(paletteToSlots(palette)).map(([slot, value]) => [`--${slot}`, value]));
}
