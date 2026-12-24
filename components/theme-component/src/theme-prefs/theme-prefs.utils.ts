import {
	DEFAULT_THEME,
	DEFAULT_THEME_ID,
	generateThemePack,
	getThemePack,
	type ThemePack,
} from "@theholocron/design-tokens";

import type { ThemeMode, ThemePrefs } from "./theme-prefs.type";

/** The name of the cookie that holds the {@link ThemePrefs}, when the app names none. */
export const DEFAULT_THEME_COOKIE = "theme";

/** The start of a selection that names a generated scheme: `seed:k3j9x`. */
export const SEED_PREFIX = "seed:";

const MODES: readonly ThemeMode[] = ["light", "dark", "system"];
const ONE_YEAR = 60 * 60 * 24 * 365;

/** What a person who never chose gets: the default scheme in light mode, with nothing saved. */
export const DEFAULT_PREFS: ThemePrefs = { mode: "light", selection: DEFAULT_THEME_ID, saved: [] };

/**
 * The selection that names a scheme generated from a seed.
 *
 * @param seed - The seed, as `randomSeed()` makes it.
 * @returns `seed:` and the seed.
 */
export const seedSelection = (seed: string): string => `${SEED_PREFIX}${seed}`;

/**
 * Whether a selection names a generated scheme rather than one in the list.
 *
 * @param selection - The selection to test.
 * @returns `true` for `seed:...`.
 */
export const isSeedSelection = (selection: string): boolean => selection.startsWith(SEED_PREFIX);

/**
 * Whether a value can be the selection of a person: a well-formed seed, or the identifier of one of the schemes.
 *
 * @param selection - The value to test.
 * @param packs - The schemes the app offers.
 * @returns `true` when it is a valid selection.
 */
export function isValidSelection(selection: unknown, packs: readonly ThemePack[]): selection is string {
	if (typeof selection !== "string") {
		return false;
	}
	if (isSeedSelection(selection)) {
		return /^[a-z0-9]{1,12}$/.test(selection.slice(SEED_PREFIX.length));
	}
	return getThemePack(selection, packs) !== undefined;
}

/**
 * The scheme a selection names. Anything unknown falls back to the default scheme, so a stale cookie can never break
 * the page.
 *
 * @param selection - The selection.
 * @param packs - The schemes the app offers.
 * @returns A scheme: generated for a seed, found in the list for an identifier, otherwise the default.
 */
export function resolvePack(selection: string, packs: readonly ThemePack[]): ThemePack {
	if (isSeedSelection(selection) && isValidSelection(selection, packs)) {
		return generateThemePack(selection.slice(SEED_PREFIX.length));
	}
	return getThemePack(selection, packs) ?? getThemePack(DEFAULT_THEME_ID, packs) ?? DEFAULT_THEME;
}

/**
 * Validates an unknown value into preferences. It is tolerant: a wrong type or an unknown identifier falls back to the
 * default, and each saved selection is kept once, so a repeat cannot take a second saved place.
 *
 * @param data - The value, for example parsed from a cookie or an API response.
 * @param packs - The schemes the app offers.
 * @returns Valid preferences.
 */
export function normalizePrefs(data: unknown, packs: readonly ThemePack[]): ThemePrefs {
	const object = (typeof data === "object" && data !== null ? data : {}) as Record<string, unknown>;
	return {
		mode: MODES.includes(object.mode as ThemeMode) ? (object.mode as ThemeMode) : DEFAULT_PREFS.mode,
		selection: isValidSelection(object.selection, packs) ? object.selection : DEFAULT_PREFS.selection,
		saved: Array.isArray(object.saved)
			? [...new Set(object.saved.filter((selection): selection is string => isValidSelection(selection, packs)))]
			: [],
	};
}

/**
 * Reads the value of the cookie. It is tolerant: bad JSON, wrong types or unknown identifiers give the defaults, never
 * an error.
 *
 * @param raw - The cookie value, as {@link serializePrefs} wrote it.
 * @param packs - The schemes the app offers.
 * @returns The preferences.
 */
export function parsePrefs(raw: string | undefined, packs: readonly ThemePack[]): ThemePrefs {
	if (!raw) {
		return DEFAULT_PREFS;
	}
	try {
		const data = JSON.parse(decodeURIComponent(raw)) as Record<string, unknown> | null;
		// The cookie keeps short keys to stay small.
		return normalizePrefs(data && { mode: data.m, selection: data.s, saved: data.v }, packs);
	} catch {
		return DEFAULT_PREFS;
	}
}

/**
 * The value of the cookie for some preferences.
 *
 * @param prefs - The preferences.
 * @returns A URI-encoded JSON string with short keys.
 */
export function serializePrefs(prefs: ThemePrefs): string {
	return encodeURIComponent(JSON.stringify({ m: prefs.mode, s: prefs.selection, v: prefs.saved }));
}

/**
 * Adds a selection to the saved ones, or takes it out when it is there.
 *
 * @param prefs - The preferences.
 * @param selection - The selection to toggle.
 * @returns New preferences.
 */
export function toggleSaved(prefs: ThemePrefs, selection: string): ThemePrefs {
	const saved = prefs.saved.includes(selection)
		? prefs.saved.filter((each) => each !== selection)
		: [...prefs.saved, selection];
	return { ...prefs, saved };
}

/**
 * Sets a cookie for a year, for every path, sent on same-site navigations. It does nothing outside a browser.
 *
 * @param name - The cookie name.
 * @param value - The value, already encoded.
 */
export function writeCookie(name: string, value: string): void {
	if (typeof document === "undefined") {
		return;
	}
	document.cookie = `${name}=${value}; path=/; max-age=${ONE_YEAR}; SameSite=Lax`;
}
