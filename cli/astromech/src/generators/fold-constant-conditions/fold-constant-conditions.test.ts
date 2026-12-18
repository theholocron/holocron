import { describe, expect, it } from "vitest";

import { foldConstantConditions } from "./fold-constant-conditions.js";

describe("foldConstantConditions", () => {
	it("drops a condition that is always true and writes `if: false` for one that never is, keeping the indentation", () => {
		const text = [
			"jobs:",
			"  a:",
			"    if: ${{ '' == '' }}",
			"    steps:",
			"      - if: ${{ false == true }}",
			"        run: one",
			"      - if: ${{ 'a' != 'b' }}",
			"        run: two",
			"      - if: ${{ 3 != 3 }}",
			"        run: three",
			"      - if: ${{ 'it''s' == 'it''s' }}",
			"        run: four",
		].join("\n");
		expect(foldConstantConditions(text)).toBe(
			[
				"jobs:",
				"  a:",
				"    steps:",
				"      - if: false",
				"        run: one",
				"      - run: two",
				"      - if: false",
				"        run: three",
				"      - run: four",
			].join("\n")
		);
	});

	it("leaves a condition with anything else in it, a mixed comparison, and a line that only mentions if", () => {
		const text = [
			"    if: ${{ github.event_name == 'push' }}",
			"    if: ${{ '' == '' && github.ref }}",
			"    if: ${{ 'a' == 'a' || 'b' == 'c' }}",
			"    if: ${{ 1 == '1' }}",
			"    if: ${{ a == b == c }}",
			"    if: true",
			"    run: echo if: ${{ '' == '' }}",
		].join("\n");
		expect(foldConstantConditions(text)).toBe(text);
	});
});
