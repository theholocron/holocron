import { describe, expect, it } from "vitest";

import { npmVersionSupportsStage } from "./npm-version-supports-stage.js";

describe("npmVersionSupportsStage", () => {
	it.each([
		["11.15.0\n", true],
		["11.15.3", true],
		["11.20.0", true],
		["12.0.0", true],
		["11.14.9", false],
		["10.9.2", false],
		["not a version", false],
		["", false],
	])("%j is %s", (output, expected) => {
		expect(npmVersionSupportsStage(output)).toBe(expected);
	});
});
