import { describe, expect, expectTypeOf, it } from "vitest";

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

describe("literal types", () => {
	it("keeps each step's value as its type", () => {
		expectTypeOf(SPACE.md).toEqualTypeOf<16>();
		expectTypeOf(RADIUS.sm).toEqualTypeOf<4>();
		expectTypeOf(FONT_SIZE.xl).toEqualTypeOf<20>();
		expect([SPACE.md, RADIUS.sm, FONT_SIZE.xl]).toEqual([16, 4, 20]);
	});
});
