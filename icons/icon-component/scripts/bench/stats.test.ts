import { describe, expect, it } from "vitest";

import { median, table } from "./stats.ts";

describe("median", () => {
	it("is the middle value of an odd count and the mean of the middle two of an even one", () => {
		expect(median([3, 1, 2])).toBe(2);
		expect(median([4, 1, 2, 3])).toBe(2.5);
	});

	it("is not a number for no values", () => {
		expect(median([])).toBeNaN();
	});
});

describe("table", () => {
	it("writes a Markdown table", () => {
		expect(table(["a", "b"], [["1", "2"]])).toBe("| a | b |\n| --- | --- |\n| 1 | 2 |");
	});
});
