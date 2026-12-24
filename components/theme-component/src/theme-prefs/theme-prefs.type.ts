/** Which colour mode a person asked for: `system` follows the operating system. */
export type ThemeMode = "dark" | "light" | "system";

/**
 * A person's theme choice. The same value goes in the cookie and, if the app keeps one, the account.
 */
export interface ThemePrefs {
	/** The colour mode. */
	mode: ThemeMode;
	/**
	 * The chosen scheme: the identifier of a scheme in the list the app offers (`"halloween"`), or a seed
	 * (`"seed:k3j9x"`) for a scheme generated on demand and never registered.
	 */
	selection: string;
	/** The selections kept in the picker, each once and in the order they were saved. */
	saved: string[];
}

/** The colour scheme of the operating system, as the page last saw it. */
export type Scheme = "dark" | "light";
