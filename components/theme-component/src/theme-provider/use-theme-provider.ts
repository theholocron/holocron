import type { ThemePack } from "@theholocron/design-tokens";
import { useCallback, useMemo, useRef, useState } from "react";

import { DEFAULT_SCHEME_COOKIE } from "../system-scheme/system-scheme.utils";
import type { Scheme, ThemePrefs } from "../theme-prefs/theme-prefs.type";
import {
	DEFAULT_THEME_COOKIE,
	isSeedSelection,
	resolvePack,
	serializePrefs,
	writeCookie,
} from "../theme-prefs/theme-prefs.utils";
import { useSystemDark } from "../use-system-dark/use-system-dark";
import type { ThemeContextValue } from "./theme-context";

/** The options of {@link useThemeProvider}. */
export interface UseThemeProviderOptions {
	/** Called with the new preferences after a person changes them (not after `replace`). */
	onChange?: (prefs: ThemePrefs) => void;
	/** The schemes the app offers. */
	packs: readonly ThemePack[];
	/** The preferences to start with, usually read from the cookie on the server. */
	prefs: ThemePrefs;
	/** The name of the cookie for the system scheme. */
	schemeCookie?: string;
	/** The scheme the server rendered with for `system` mode. */
	systemHint?: Scheme;
	/** The name of the cookie for the preferences. */
	themeCookie?: string;
}

/** What {@link useThemeProvider} works out. */
export interface ThemeProviderState {
	/** The value for the context. */
	context: ThemeContextValue;
	/** The colour mode now in effect: `system` resolved to `light` or `dark`. */
	mode: Scheme;
	/** The scheme in effect. */
	pack: ThemePack;
	/** Whether the scheme is generated from a seed, so it has no theme of its own and is applied with CSS variables. */
	seeded: boolean;
}

/**
 * The state of a `ThemeProvider`: the preferences, the cookie they are written to, the system scheme and the scheme
 * they resolve to.
 *
 * @param options - See {@link UseThemeProviderOptions}.
 * @returns See {@link ThemeProviderState}.
 */
export function useThemeProvider(options: UseThemeProviderOptions): ThemeProviderState {
	const {
		onChange,
		packs,
		prefs: initial,
		schemeCookie = DEFAULT_SCHEME_COOKIE,
		systemHint,
		themeCookie = DEFAULT_THEME_COOKIE,
	} = options;
	const [prefs, setPrefs] = useState(initial);
	const prefsRef = useRef(initial);
	const onChangeRef = useRef(onChange);
	onChangeRef.current = onChange;
	const systemDark = useSystemDark({ cookieName: schemeCookie, enabled: prefs.mode === "system", hint: systemHint });

	const replace = useCallback(
		(next: ThemePrefs) => {
			prefsRef.current = next;
			setPrefs(next);
			writeCookie(themeCookie, serializePrefs(next));
		},
		[themeCookie]
	);

	const update = useCallback(
		(next: ThemePrefs | ((prev: ThemePrefs) => ThemePrefs)) => {
			const value = typeof next === "function" ? next(prefsRef.current) : next;
			replace(value);
			onChangeRef.current?.(value);
		},
		[replace]
	);

	const context = useMemo<ThemeContextValue>(() => ({ prefs, replace, update }), [prefs, replace, update]);
	const mode = prefs.mode === "system" ? (systemDark ? "dark" : "light") : prefs.mode;

	return { context, mode, pack: resolvePack(prefs.selection, packs), seeded: isSeedSelection(prefs.selection) };
}
