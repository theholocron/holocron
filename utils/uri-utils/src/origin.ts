const LABEL = "[a-z0-9-]+";

/** Splits a comma-separated list, trimming each item and dropping blanks.
 *
 * @example
 * ```ts
 * parseList(" a , ,b,"); // ["a", "b"]
 * parseList(undefined, "x,y"); // ["x", "y"]
 * ```
 */
export function parseList(value: string | undefined, fallback = ""): string[] {
	return (value ?? fallback)
		.split(",")
		.map((s) => s.trim())
		.filter(Boolean);
}

/** Turns an origin pattern such as `https://*-web.example.dev` into an anchored, case-insensitive matcher.
 * `*` stands for one hostname label (`[a-z0-9-]+`), never a `/` or a `.`; every other regular expression
 * character in the pattern is matched literally.
 *
 * @example
 * ```ts
 * const re = patternToRegExp("https://*-web.example.dev");
 * re.test("https://pr-1-web.example.dev"); // true
 * re.test("https://a.b-web.example.dev"); // false
 * ```
 */
export function patternToRegExp(pattern: string): RegExp {
	const source = pattern
		.split("*")
		.map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
		.join(LABEL);
	return new RegExp(`^${source}$`, "i");
}

/** Whether `origin` is in the `exact` list or matches one of the `patterns`. A missing origin is never allowed.
 *
 * @example
 * ```ts
 * const patterns = [patternToRegExp("https://*-web.example.dev")];
 * isAllowedOrigin("http://localhost:3000", ["http://localhost:3000"], patterns); // true
 * isAllowedOrigin("https://pr-1-web.example.dev", [], patterns); // true
 * isAllowedOrigin(null, [], patterns); // false
 * ```
 */
export function isAllowedOrigin(origin: string | null | undefined, exact: string[], patterns: RegExp[]): boolean {
	if (!origin) return false;
	return exact.includes(origin) || patterns.some((re) => re.test(origin));
}
