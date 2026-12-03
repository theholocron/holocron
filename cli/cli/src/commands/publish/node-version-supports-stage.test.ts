import { describe, expect, it } from "vitest";

import { nodeVersionSupportsStage } from "./node-version-supports-stage.js";

describe("nodeVersionSupportsStage", () => {
	it.each([
		["v22.14.0\n", true],
		["v22.22.2", true],
		["v24.0.0", true],
		["25.2.1", true],
		["v22.13.1", false],
		["v20.19.0", false],
		["not a version", false],
		["", false],
	])("%j is %s", (output, expected) => {
		expect(nodeVersionSupportsStage(output)).toBe(expected);
	});
});
