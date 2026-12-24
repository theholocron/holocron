import { describe, expect, test } from "vitest";

import * as uri from "./index.ts";

describe("parseList", () => {
	test("splits, trims and drops blanks", () => {
		expect(uri.parseList(" a , ,b,")).toEqual(["a", "b"]);
	});

	test("uses the fallback when unset", () => {
		expect(uri.parseList(undefined, "x,y")).toEqual(["x", "y"]);
		expect(uri.parseList(undefined)).toEqual([]);
	});

	test("an empty string is not replaced by the fallback", () => {
		expect(uri.parseList("", "x")).toEqual([]);
	});
});

describe("patternToRegExp", () => {
	const re = uri.patternToRegExp("https://*-web.rando-id.dev");

	test("matches a preview host", () => {
		expect(re.test("https://feat-670-web-theme-sync-web.rando-id.dev")).toBe(true);
	});

	test("is case-insensitive", () => {
		expect(re.test("HTTPS://PR-1-WEB.RANDO-ID.DEV")).toBe(true);
	});

	test("is anchored and does not let `*` cross a dot or a path", () => {
		expect(re.test("https://evil.com/https://a-web.rando-id.dev")).toBe(false);
		expect(re.test("https://a.b-web.rando-id.dev")).toBe(false);
		expect(re.test("https://a-web.rando-id.dev.evil.com")).toBe(false);
		expect(re.test("http://a-web.rando-id.dev")).toBe(false);
	});

	test("escapes the dots in the pattern", () => {
		expect(re.test("https://a-web.rando-idxdev")).toBe(false);
	});

	test("escapes other regular expression characters", () => {
		const plus = uri.patternToRegExp("https://a+b.example.dev");
		expect(plus.test("https://a+b.example.dev")).toBe(true);
		expect(plus.test("https://aab.example.dev")).toBe(false);
	});

	test("a pattern without `*` matches only itself", () => {
		const literal = uri.patternToRegExp("https://app.example.dev");
		expect(literal.test("https://app.example.dev")).toBe(true);
		expect(literal.test("https://x.example.dev")).toBe(false);
	});
});

describe("isAllowedOrigin", () => {
	const exact = ["http://localhost:3000"];
	const patterns = [uri.patternToRegExp("https://*-web.rando-id.dev")];

	test("allows an exact origin", () => {
		expect(uri.isAllowedOrigin("http://localhost:3000", exact, patterns)).toBe(true);
	});

	test("allows a pattern match", () => {
		expect(uri.isAllowedOrigin("https://pr-1-web.rando-id.dev", exact, patterns)).toBe(true);
	});

	test("refuses anything else, and a missing origin", () => {
		expect(uri.isAllowedOrigin("https://example.com", exact, patterns)).toBe(false);
		expect(uri.isAllowedOrigin(null, exact, patterns)).toBe(false);
		expect(uri.isAllowedOrigin(undefined, exact, patterns)).toBe(false);
		expect(uri.isAllowedOrigin("", exact, patterns)).toBe(false);
	});
});
