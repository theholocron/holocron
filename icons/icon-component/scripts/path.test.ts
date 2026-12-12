import { describe, expect, it } from "vitest";

import { formatNumber, parsePath, transformPath } from "./path.ts";

const flip = { height: 100, scale: 1 };

describe("parsePath", () => {
	it("reads commands, their groups and the implicit repeats", () => {
		expect(parsePath("M1 2l3 4 5 6z")).toEqual([
			{ command: "M", groups: [[1, 2]] },
			{
				command: "l",
				groups: [
					[3, 4],
					[5, 6],
				],
			},
			{ command: "z", groups: [] },
		]);
	});

	it("reads signs, decimals, exponents and commas as separators", () => {
		expect(parsePath("M-1.5,.5e1")).toEqual([{ command: "M", groups: [[-1.5, 5]] }]);
		expect(parsePath("M1-2")).toEqual([{ command: "M", groups: [[1, -2]] }]);
	});

	it("reads arc flags glued to the next number", () => {
		expect(parsePath("a1 1 0 011 5")[0]?.groups[0]).toEqual([1, 1, 0, 0, 1, 1, 5]);
	});

	it("throws for a character that is no command", () => {
		expect(() => parsePath("M0 0X1")).toThrow(/Unexpected "X"/);
	});

	it("throws for a character after the last group", () => {
		expect(() => parsePath("l1 2 ?")).toThrow(/Unexpected "\?"/);
	});

	it("throws for a missing number", () => {
		expect(() => parsePath("M0")).toThrow(/Expected a number/);
		expect(() => parsePath("M")).toThrow(/Expected a number|no arguments/);
		expect(() => parsePath("a1 1 0 2 1 5 6")).toThrow(/Expected a number/);
	});
});

describe("formatNumber", () => {
	it("rounds, drops trailing zeros and the sign of zero", () => {
		expect(formatNumber(1.005, 1)).toBe("1");
		expect(formatNumber(1.25, 2)).toBe("1.25");
		expect(formatNumber(-0.001, 2)).toBe("0");
		expect(formatNumber(0.5, 2)).toBe(".5");
		expect(formatNumber(-0.25, 2)).toBe("-.25");
		expect(formatNumber(10.5, 2)).toBe("10.5");
	});
});

describe("transformPath", () => {
	it("flips absolute coordinates about the height and relative ones about zero", () => {
		expect(transformPath("M10 20L30 40h5v6z", flip)).toBe("M10 80L30 60h5v-6z");
	});

	it("scales every length", () => {
		expect(transformPath("M10 20h30v40", { height: 200, scale: 2 })).toBe("M20 160h60v-80");
	});

	it("moves absolute H and V, with V measured from the top", () => {
		expect(transformPath("H5V10", flip)).toBe("H5V90");
	});

	it("flips every pair of a curve", () => {
		expect(transformPath("C1 2 3 4 5 6S7 8 9 10Q1 2 3 4T5 6", flip)).toBe(
			"C1 98 3 96 5 94S7 92 9 90Q1 98 3 96T5 94"
		);
		expect(transformPath("c1 2 3 4 5 6", flip)).toBe("c1-2 3-4 5-6");
	});

	it("mirrors an arc: the sweep and the rotation reverse, the radii only scale", () => {
		expect(transformPath("A5 6 30 1 0 10 20", { height: 100, scale: 2 })).toBe("A10 12-30 1 1 20 60");
		expect(transformPath("a5 6 30 0 1 10 20", flip)).toBe("a5 6-30 0 0 10-20");
	});

	it("repeats a command's groups the way the source did", () => {
		expect(transformPath("l1 2 3 4", flip)).toBe("l1-2 3-4");
	});

	it("rounds to the precision and keeps it short", () => {
		expect(transformPath("M0.123 0.456", { height: 1, precision: 1, scale: 1 })).toBe("M.1.5");
		expect(transformPath("M0.123456 1", { height: 1, scale: 1 })).toBe("M.12 0");
	});

	it("keeps a path with a close and no argument", () => {
		expect(transformPath("Zz", flip)).toBe("Zz");
	});
});
