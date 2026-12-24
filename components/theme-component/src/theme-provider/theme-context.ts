import { createContext, useContext } from "react";

import type { ThemePrefs } from "../theme-prefs/theme-prefs.type";

/** What {@link useThemePrefs} returns. */
export interface ThemeContextValue {
	/** The current choice. */
	prefs: ThemePrefs;
	/**
	 * Applies a change a person made: the new preferences take effect, go in the cookie, and reach the provider's
	 * `onChange`. It takes the next preferences, or a function from the current ones, so two changes in a row both land.
	 */
	update: (next: ThemePrefs | ((prev: ThemePrefs) => ThemePrefs)) => void;
	/**
	 * Applies preferences that came from elsewhere (the account, another tab): the same as {@link update}, but
	 * `onChange` is not called, so the app does not send back what it just received.
	 */
	replace: (next: ThemePrefs) => void;
}

/** The context of the provider. Read it with {@link useThemePrefs}. */
export const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * The current theme choice and the functions that change it.
 *
 * @returns See {@link ThemeContextValue}.
 * @throws When called outside a `ThemeProvider`.
 */
export function useThemePrefs(): ThemeContextValue {
	const value = useContext(ThemeContext);
	if (!value) {
		throw new Error("useThemePrefs must be used inside <ThemeProvider>");
	}
	return value;
}
