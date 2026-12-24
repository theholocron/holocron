import type { Scheme } from "../theme-prefs/theme-prefs.type";

// With the mode set to `system` the server cannot know the colour scheme of the operating system. It renders from a
// hint cookie, the scheme this browser last resolved, so a repeat visit paints right. When the hint is missing or
// wrong, a blocking inline script hides the page before first paint and the provider reveals it once it has applied
// the real scheme.

/** The name of the cookie that holds the last system scheme the browser saw, when the app names none. */
export const DEFAULT_SCHEME_COOKIE = "theme-scheme";

/** The attribute the script sets on `<html>` while the page waits for the real scheme. */
export const PENDING_ATTR = "data-theme-pending";

/** How long the page stays hidden, at most, in milliseconds. A stalled hydration can never leave it blank. */
export const REVEAL_FALLBACK_MS = 3000;

/**
 * Reads the scheme cookie.
 *
 * @param raw - The cookie value.
 * @returns `"light"` or `"dark"`, or `undefined` for anything else.
 */
export const parseScheme = (raw: string | undefined): Scheme | undefined =>
	raw === "light" || raw === "dark" ? raw : undefined;

/** CSS that keeps the page hidden while the scheme is unresolved. Put it in a `<style>` in the head. */
export const PENDING_CSS = `html[${PENDING_ATTR}] body{visibility:hidden}`;

/**
 * The source of the blocking script. It marks the page pending when the scheme of the operating system differs from the
 * hint the server rendered with, and a timeout ({@link REVEAL_FALLBACK_MS}) reveals the page anyway. Put it in a
 * `<script>` in the head.
 *
 * @param hint - The scheme the server rendered with, from the cookie.
 * @returns JavaScript source.
 */
export function systemSchemeScript(hint: Scheme | undefined): string {
	const root = "document.documentElement";
	return (
		`try{var d=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";` +
		`if(d!==${JSON.stringify(hint ?? null)}){${root}.setAttribute("${PENDING_ATTR}","");` +
		`setTimeout(function(){${root}.removeAttribute("${PENDING_ATTR}")},${REVEAL_FALLBACK_MS})}}catch(e){}`
	);
}
