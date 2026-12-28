import { describe, expect, it } from "vitest";

import { parseFlagValue } from "./parse-flag-value.js";

describe("parseFlagValue", () => {
	it("reads each type", () => {
		expect(parseFlagValue("boolean", "true")).toBe(true);
		expect(parseFlagValue("boolean", "false")).toBe(false);
		expect(parseFlagValue("number", "2.5")).toBe(2.5);
		expect(parseFlagValue("string", "on")).toBe("on");
		expect(parseFlagValue("json", '{"a":1}')).toEqual({ a: 1 });
		expect(parseFlagValue("json", "[1]")).toEqual([1]);
	});

	it.each([
		["boolean", "yes", /true or false/],
		["number", "abc", /takes a number/],
		["number", " ", /takes a number/],
		["json", "{bad", /takes JSON/],
		["json", "3", /object or array/],
	] as const)("refuses %s %j", (type, text, pattern) => {
		expect(() => parseFlagValue(type, text)).toThrow(pattern);
	});
});
