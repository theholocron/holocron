// Template for adding a new theme pack.
//
// To create a new theme:
//   1. Copy this file to `<theme-name>.theme.ts` in this directory.
//   2. Rename `EXAMPLE_THEME` to your theme's SCREAMING_SNAKE_CASE
//      constant (e.g. `HOLIDAY_THEME`).
//   3. Fill in the seven colours of each mode. `definePack` derives
//      `contrast`, `success` and `danger`; set them only to override.
//   4. Add the constant to the list in `./holiday.theme.ts` or
//      `./everyday.theme.ts`, which `./index.ts` registers.
//   5. For seasonal packs, set `activeFrom` and `activeTo` —
//      `getActiveSeasonalPacks(ALL_THEME_PACKS, now)` resolves the active
//      set at runtime, including year-wrapping windows.
//   6. Add the id to the list in `packs.test.ts`. Ids are stored in cookies
//      and accounts, so it never changes once shipped.
//
// This file compiles but is NOT registered. Keep it in sync with the
// `ThemePackInput` type so it always documents what a real theme has to
// include — that's the "living document" part.

import { definePack, type ThemePack } from "../themes";

export const EXAMPLE_THEME: ThemePack = definePack({
	// Unique slug for storage / URL params / user preferences. Stable
	// across versions — renaming this breaks every saved preference.
	id: "example",

	// Human-readable name shown in the theme picker UI.
	name: "Example",

	// 'default' — ships with the app, always available.
	// 'seasonal' — active only during the activeFrom..activeTo window.
	// 'custom' — user-created or one-off (org-branded packs, etc).
	kind: "seasonal",

	// Marks the pack as one for a paid tier. What that means is the
	// consumer's rule; the tokens only record it.
	isPaid: false,

	// Annually-recurring window during which a seasonal pack should
	// appear in the active set. Month is 1-12, day is 1-31. Windows
	// that wrap the year boundary (e.g. Dec 15 → Jan 5) are supported.
	// Omit both fields entirely for non-seasonal packs.
	activeFrom: { month: 12, day: 15 },
	activeTo: { month: 1, day: 5 },

	// Light palette — used when the user is in light mode (or system
	// resolves to light). The seven colours are required; `contrast`,
	// `success` and `danger` are derived when left out.
	light: {
		background: "#FFFFFF", // page background
		foreground: "#1A1A1A", // primary text
		primary: "#1A1A1A", // main brand color — buttons, links
		secondary: "#777777", // secondary actions
		accent: "#FF6B6B", // selection / focused-state highlight
		muted: "#F5F5F5", // subtle surfaces — cards, dividers
		border: "#1A1A1A", // strokes between sections
	},

	// Dark palette — same slots as light, inverted for dark mode.
	dark: {
		background: "#1A1A1A",
		foreground: "#FFFFFF",
		primary: "#FFFFFF",
		secondary: "#999999",
		accent: "#FF6B6B",
		muted: "#2A2A2A",
		border: "#FFFFFF",
	},
});
