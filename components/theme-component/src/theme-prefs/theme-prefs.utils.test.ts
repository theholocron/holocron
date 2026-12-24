import { DEFAULT_THEME, DEFAULT_THEME_ID } from "@theholocron/design-tokens";
import { afterEach, describe, expect, it } from "vitest";

import { TEST_PACKS } from "../testing/tamagui";
import {
	DEFAULT_PREFS,
	isSeedSelection,
	isValidSelection,
	normalizePrefs,
	parsePrefs,
	resolvePack,
	seedSelection,
	serializePrefs,
	toggleSaved,
	writeCookie,
} from "./theme-prefs.utils";

describe("parsePrefs and serializePrefs", () => {
	it("round-trips", () => {
		const prefs = { mode: "dark" as const, selection: "halloween", saved: ["ocean", seedSelection("abc1")] };

		expect(parsePrefs(serializePrefs(prefs), TEST_PACKS)).toEqual(prefs);
	});

	it("keeps the short keys, so the cookie stays small", () => {
		const raw = serializePrefs({ mode: "system", selection: "ocean", saved: ["halloween"] });

		expect(JSON.parse(decodeURIComponent(raw))).toEqual({ m: "system", s: "ocean", v: ["halloween"] });
	});

	it("gives the defaults for a missing, garbled or wrong-shaped cookie", () => {
		expect(parsePrefs(undefined, TEST_PACKS)).toEqual(DEFAULT_PREFS);
		expect(parsePrefs("%7Bnot-json", TEST_PACKS)).toEqual(DEFAULT_PREFS);
		expect(parsePrefs(encodeURIComponent("null"), TEST_PACKS)).toEqual(DEFAULT_PREFS);
		expect(parsePrefs(encodeURIComponent(JSON.stringify({ m: "neon", s: 5, v: "x" })), TEST_PACKS)).toEqual(
			DEFAULT_PREFS
		);
	});

	it("drops unknown identifiers and malformed seeds", () => {
		const raw = encodeURIComponent(
			JSON.stringify({ m: "dark", s: "gone", v: ["gone", "seed:BAD!", "seed:ok1", "halloween"] })
		);

		expect(parsePrefs(raw, TEST_PACKS)).toEqual({
			mode: "dark",
			selection: "default",
			saved: ["seed:ok1", "halloween"],
		});
	});

	it("knows only the schemes it is given", () => {
		const raw = serializePrefs({ mode: "light", selection: "halloween", saved: [] });

		expect(parsePrefs(raw, [DEFAULT_THEME]).selection).toBe(DEFAULT_THEME_ID);
	});
});

describe("normalizePrefs", () => {
	it("accepts good values and falls back on anything else", () => {
		expect(normalizePrefs({ mode: "dark", selection: "halloween", saved: ["ocean"] }, TEST_PACKS)).toEqual({
			mode: "dark",
			selection: "halloween",
			saved: ["ocean"],
		});
		expect(normalizePrefs(null, TEST_PACKS)).toEqual(DEFAULT_PREFS);
		expect(normalizePrefs("nope", TEST_PACKS)).toEqual(DEFAULT_PREFS);
		expect(normalizePrefs({ mode: "neon", selection: 4, saved: "x" }, TEST_PACKS)).toEqual(DEFAULT_PREFS);
	});

	it("keeps each saved theme once, in order, so a repeat cannot take a second place", () => {
		const prefs = normalizePrefs(
			{ selection: "default", saved: ["halloween", "ocean", "halloween", "bogus"] },
			TEST_PACKS
		);

		expect(prefs.saved).toEqual(["halloween", "ocean"]);
	});
});

describe("selections", () => {
	it("tells a seed from an identifier", () => {
		expect(seedSelection("k3j9x")).toBe("seed:k3j9x");
		expect(isSeedSelection("seed:x")).toBe(true);
		expect(isSeedSelection("halloween")).toBe(false);
	});

	it("accepts a seed of up to twelve lowercase letters and digits", () => {
		expect(isValidSelection("seed:abcdefghijkl", TEST_PACKS)).toBe(true);
		expect(isValidSelection("seed:abcdefghijklm", TEST_PACKS)).toBe(false);
		expect(isValidSelection("seed:", TEST_PACKS)).toBe(false);
		expect(isValidSelection("seed:ABC", TEST_PACKS)).toBe(false);
		expect(isValidSelection(5, TEST_PACKS)).toBe(false);
	});
});

describe("resolvePack", () => {
	it("finds a scheme in the list, generates a seeded one, and falls back to the default", () => {
		expect(resolvePack("halloween", TEST_PACKS).id).toBe("halloween");
		expect(resolvePack("seed:abc1", TEST_PACKS).id).toMatch(/^seed-/);
		expect(resolvePack("seed:abc1", TEST_PACKS)).toEqual(resolvePack("seed:abc1", TEST_PACKS));
		expect(resolvePack("nope", TEST_PACKS).id).toBe("default");
		expect(resolvePack("seed:BAD!", TEST_PACKS).id).toBe("default");
	});

	it("falls back to the default scheme even when the list has none", () => {
		expect(resolvePack("nope", [])).toBe(DEFAULT_THEME);
	});
});

describe("toggleSaved", () => {
	it("adds a selection and takes it out again", () => {
		const once = toggleSaved(DEFAULT_PREFS, "halloween");

		expect(once.saved).toEqual(["halloween"]);
		expect(toggleSaved(once, "halloween").saved).toEqual([]);
	});

	it("leaves the mode and the selection alone", () => {
		expect(toggleSaved({ mode: "dark", selection: "ocean", saved: [] }, "ocean")).toEqual({
			mode: "dark",
			selection: "ocean",
			saved: ["ocean"],
		});
	});
});

describe("writeCookie", () => {
	afterEach(() => {
		document.cookie = "test-cookie=; path=/; max-age=0";
	});

	it("sets a cookie the page can read back", () => {
		writeCookie("test-cookie", "dark");

		expect(document.cookie).toContain("test-cookie=dark");
	});
});
