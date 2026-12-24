import type { ThemePack } from "./theme.type";

// The values are the theme the components were built on before they moved to Tamagui: blue is the primary colour (shade 6 in
// the light scheme and 8 in the dark one), green and red are the success and danger colours, gray the neutrals.
/** The default colour scheme, taken from the theme the components used before the move to Tamagui. */
export const DEFAULT_THEME: ThemePack = {
	id: "default",
	name: "Holocron",
	kind: "default",
	isPaid: false,
	light: {
		background: "#ffffff",
		foreground: "#000000",
		primary: "#228be6",
		secondary: "#868e96",
		accent: "#339af0",
		muted: "#f1f3f5",
		border: "#dee2e6",
		contrast: "#ffffff",
		success: "#40c057",
		danger: "#e03131",
	},
	dark: {
		background: "#242424",
		foreground: "#c9c9c9",
		primary: "#1971c2",
		secondary: "#828282",
		accent: "#228be6",
		muted: "#2e2e2e",
		border: "#424242",
		contrast: "#ffffff",
		success: "#2f9e44",
		danger: "#e03131",
	},
};
