import { describe, expect, it } from "vitest";

import { FONT_SIZE, RADIUS, SPACE } from "./scales";

const STEPS = ["lg", "md", "sm", "xl", "xs"];

describe.each([
	["SPACE", SPACE],
	["RADIUS", RADIUS],
	["FONT_SIZE", FONT_SIZE],
])("%s", (_name, scale) => {
	it("has every step", () => {
		expect(Object.keys(scale).sort()).toEqual(STEPS);
	});

	it("grows from xs to xl", () => {
		const values = [scale.xs, scale.sm, scale.md, scale.lg, scale.xl];

		expect(values).toEqual([...values].sort((a, b) => a - b));
	});
});
