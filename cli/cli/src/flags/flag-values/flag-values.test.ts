import { describe, expect, it } from "vitest";

import { allowedFlagValues, hasFlagValue, matchesFlagType, sameFlagValue, showFlagValue } from "./flag-values.js";

describe("sameFlagValue", () => {
	it("compares scalars and objects by content, in any key order", () => {
		expect(sameFlagValue(true, true)).toBe(true);
		expect(sameFlagValue("a", "b")).toBe(false);
		expect(sameFlagValue({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1 })).toBe(true);
		expect(sameFlagValue({ a: 1 }, { a: 2 })).toBe(false);
		expect(sameFlagValue(undefined, null)).toBe(true);
		expect(sameFlagValue({ b: 1, a: 2 }, { a: 2, b: 1 })).toBe(true);
		expect(sameFlagValue({ a: 1, b: 1, c: 1 }, { c: 1, b: 1, a: 1 })).toBe(true);
	});
});

describe("hasFlagValue", () => {
	it("finds a value in a list", () => {
		expect(hasFlagValue(["a", { x: 1 }], { x: 1 })).toBe(true);
		expect(hasFlagValue(["a"], "b")).toBe(false);
	});
});

describe("allowedFlagValues", () => {
	it("gives a boolean false and true when it declares none, and the list otherwise", () => {
		expect(allowedFlagValues({ type: "boolean" })).toEqual([false, true]);
		expect(allowedFlagValues({ type: "string", values: ["a", "b"] })).toEqual(["a", "b"]);
		expect(allowedFlagValues({ type: "string" })).toEqual([]);
	});
});

describe("matchesFlagType", () => {
	it.each([
		["boolean", true, true],
		["boolean", "true", false],
		["string", "a", true],
		["string", 1, false],
		["number", 2, true],
		["number", Number.NaN, false],
		["json", { a: 1 }, true],
		["json", [1], true],
		["json", null, false],
		["json", "x", false],
	] as const)("%s takes %j: %s", (type, value, expected) => {
		expect(matchesFlagType(type, value)).toBe(expected);
	});
});

describe("showFlagValue", () => {
	it("quotes a string and says when nothing is set", () => {
		expect(showFlagValue("on")).toBe('"on"');
		expect(showFlagValue(false)).toBe("false");
		expect(showFlagValue(undefined)).toBe("(not set)");
	});
});
