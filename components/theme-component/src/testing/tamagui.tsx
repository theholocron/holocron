import { defaultConfig } from "@tamagui/config/v5";
import { DEFAULT_THEME, type ThemePack } from "@theholocron/design-tokens";
import { HALLOWEEN_THEME, OCEAN_THEME, WINTER_HOLIDAYS_THEME } from "@theholocron/design-tokens/packs";
import { buildThemes } from "@theholocron/holocron-adapter-tamagui";
import type { ReactNode } from "react";
import { createTamagui, TamaguiProvider } from "tamagui";

// Only for the tests and the stories: the component holds no schemes, so the ones it is shown come from here.

/** A few real schemes: the default, two holiday ones and an everyday one. */
export const TEST_PACKS: readonly ThemePack[] = [DEFAULT_THEME, WINTER_HOLIDAYS_THEME, HALLOWEEN_THEME, OCEAN_THEME];

/** The holiday scheme the tests and stories treat as in season. */
export const TEST_IN_SEASON: ThemePack = WINTER_HOLIDAYS_THEME;

/** A Tamagui configuration with a theme for each of {@link TEST_PACKS}. */
export const testConfig = createTamagui({
	...defaultConfig,
	themes: { ...defaultConfig.themes, ...buildThemes(TEST_PACKS) },
});

/** Wraps what it is given in a Tamagui provider that knows the test schemes. */
export function TestProviders(props: { children: ReactNode }) {
	return (
		<TamaguiProvider config={testConfig} defaultTheme="light">
			{props.children}
		</TamaguiProvider>
	);
}
