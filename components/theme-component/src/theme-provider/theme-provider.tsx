import { themeCssVars } from "@theholocron/holocron-adapter-tamagui";
import type { ReactNode } from "react";
import { Theme, YStack } from "tamagui";

import { ThemeContext } from "./theme-context";
import { useThemeProvider, type UseThemeProviderOptions } from "./use-theme-provider";

/** The props of {@link ThemeProvider}. */
export interface ThemeProviderProps extends Omit<UseThemeProviderOptions, "prefs"> {
	/** What to theme. */
	children: ReactNode;
	/** The preferences to start with, usually read from the cookie on the server with `parsePrefs`. */
	initialPrefs: UseThemeProviderOptions["prefs"];
}

/**
 * Applies the chosen colour scheme to everything below it, and keeps the choice in a cookie. A scheme in `packs` is a
 * Tamagui theme, `light_<id>` or `dark_<id>`, so the Tamagui configuration must have been built with them
 * (`buildThemes(packs)` of the adapter); a scheme generated from a seed has no theme of its own, so the `default` one
 * is used with the generated palette laid on as CSS variables.
 *
 * With the mode set to `system`, it follows the operating system, remembers the scheme in a cookie for the next render
 * on the server, and reveals the page that the blocking script (`systemSchemeScript`) hid.
 *
 * @remarks
 * It decides nothing about who may save what, and it talks to no server: `onChange` is where the app syncs the choice,
 * and `useThemePrefs().replace` is where a choice from elsewhere comes in.
 *
 * @example
 * ```tsx
 * <ThemeProvider packs={ALL_THEME_PACKS} initialPrefs={parsePrefs(cookie, ALL_THEME_PACKS)} onChange={sync}>
 *   <App />
 * </ThemeProvider>
 * ```
 */
export function ThemeProvider(props: ThemeProviderProps) {
	const { children, initialPrefs, ...options } = props;
	const { context, mode, pack, seeded } = useThemeProvider({ ...options, prefs: initialPrefs });

	return (
		<ThemeContext.Provider value={context}>
			<Theme name={mode}>
				{/* Scheme ids are registered when the configuration is built, so they are not in the literal theme-name union. */}
				<Theme name={(seeded ? "default" : pack.id) as never}>
					<YStack
						minHeight="100vh"
						backgroundColor="background"
						data-theme-pack={pack.id}
						style={{ color: "var(--color)", ...(seeded ? themeCssVars(pack[mode]) : {}) }}
					>
						{children}
					</YStack>
				</Theme>
			</Theme>
		</ThemeContext.Provider>
	);
}
