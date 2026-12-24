import { useEffect, useState } from "react";

import { PENDING_ATTR } from "../system-scheme/system-scheme.utils";
import type { Scheme } from "../theme-prefs/theme-prefs.type";
import { writeCookie } from "../theme-prefs/theme-prefs.utils";

/** The options of {@link useSystemDark}. */
export interface UseSystemDarkOptions {
	/** The name of the cookie to remember the resolved scheme in, so the server can render it on the next visit. */
	cookieName: string;
	/** Whether to follow the operating system at all. Off, the hook watches nothing and returns `false` or the hint. */
	enabled: boolean;
	/** The scheme the server rendered with, from the cookie. It is what the first render uses. */
	hint?: Scheme;
}

/**
 * Follows the colour scheme of the operating system while the mode is `system`. It remembers the scheme in a cookie,
 * and, once the real scheme is applied, takes the pending mark off `<html>` that the blocking script set, which
 * reveals the page.
 *
 * @param options - See {@link UseSystemDarkOptions}.
 * @returns `true` while the system is dark.
 */
export function useSystemDark(options: UseSystemDarkOptions): boolean {
	const { cookieName, enabled, hint } = options;
	const [dark, setDark] = useState(hint === "dark");
	const [resolved, setResolved] = useState(false);

	useEffect(() => {
		if (!enabled) {
			return;
		}
		const query = window.matchMedia("(prefers-color-scheme: dark)");
		const update = () => {
			setDark(query.matches);
			writeCookie(cookieName, query.matches ? "dark" : "light");
			setResolved(true);
		};
		update();
		query.addEventListener("change", update);
		return () => query.removeEventListener("change", update);
	}, [cookieName, enabled]);

	// Runs after the commit that carries the resolved scheme, so the page is revealed already themed.
	useEffect(() => {
		if (resolved) {
			document.documentElement.removeAttribute(PENDING_ATTR);
		}
	}, [resolved]);

	return dark;
}
