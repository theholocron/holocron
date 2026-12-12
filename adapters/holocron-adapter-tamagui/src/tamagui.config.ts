import { defaultConfig } from "@tamagui/config/v5";
import type { CreateTamaguiProps } from "@tamagui/web";
import { DEFAULT_THEME, RADIUS, SPACE } from "@theholocron/design-tokens";
import { createTamagui } from "tamagui";

import { buildThemes } from "./build-themes";

const props = {
	...defaultConfig,
	settings: { ...defaultConfig.settings, onlyAllowShorthands: false },
	themes: {
		...defaultConfig.themes,
		...buildThemes(DEFAULT_THEME, { dark: defaultConfig.themes.dark, light: defaultConfig.themes.light }),
	},
	tokens: {
		...defaultConfig.tokens,
		radius: { ...defaultConfig.tokens.radius, ...RADIUS },
		space: { ...defaultConfig.tokens.space, ...SPACE },
	},
} satisfies CreateTamaguiProps;

/**
 * The Tamagui configuration the Storybooks, dev apps and tests of every package share, and the only place the colour
 * schemes and scales of `@theholocron/design-tokens` meet Tamagui. It is Tamagui's v5 defaults (fonts, media queries,
 * control sizes) with:
 *
 * - the `light` and `dark` themes, and their `primary`, `success` and `danger` sub-themes, filled from the default
 * colour scheme;
 * - the `xs` to `xl` steps of the spacing and radius scales added to the numbered tokens (the font-size scale is not
 * used yet: Tamagui's own type sizes stay);
 * - the long style names (`marginTop`, `alignItems`) allowed beside the shorthands.
 *
 * The components import from `tamagui` only and name tokens and themes, never colours, so swapping the library means
 * rewriting this file. An application can pass its own configuration to its own provider as long as it has the same
 * theme and token names.
 */
export const config = createTamagui(props);

/** The type of {@link config}, which `tamagui` reads to type tokens, themes and shorthands. */
export type AppConfig = typeof config;

declare module "tamagui" {
	// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the documented way to type a Tamagui config
	interface TamaguiCustomConfig extends AppConfig {}
}
