import { readableOn } from "./color";
import type { ThemePack, ThemePackInput, ThemePalette, ThemePaletteInput } from "./theme.type";

/** The success colour of a scheme that sets none: the default scheme's, one per mode. */
export const DEFAULT_SUCCESS = {
	/** In the light palette. */
	light: "#40c057",
	/** In the dark palette. */
	dark: "#2f9e44",
} as const;

/** The danger colour of a scheme that sets none. */
export const DEFAULT_DANGER = {
	/** In the light palette. */
	light: "#e03131",
	/** In the dark palette. */
	dark: "#e03131",
} as const;

/**
 * Fills the colours a palette leaves out. `success` and `danger` take the shared defaults; `contrast` is
 * the more readable of `#ffffff` and `#000000` on `primary` (the fill it is mostly drawn on). A colour the palette does set is kept.
 *
 * @param palette - The palette as written.
 * @param mode - Which mode it is for, because the success colour differs between them.
 * @returns A full palette.
 */
export function completePalette(palette: ThemePaletteInput, mode: "dark" | "light"): ThemePalette {
	return {
		...palette,
		contrast: palette.contrast ?? readableOn(palette.primary, "#ffffff", "#000000"),
		success: palette.success ?? DEFAULT_SUCCESS[mode],
		danger: palette.danger ?? DEFAULT_DANGER[mode],
	};
}

/**
 * Turns a scheme written with seven colours per mode into a full {@link ThemePack}, so no scheme is edited by hand when
 * the palette grows a slot.
 *
 * @param input - The scheme as written.
 * @returns The scheme with `contrast`, `success` and `danger` filled in.
 */
export function definePack(input: ThemePackInput): ThemePack {
	return { ...input, light: completePalette(input.light, "light"), dark: completePalette(input.dark, "dark") };
}
