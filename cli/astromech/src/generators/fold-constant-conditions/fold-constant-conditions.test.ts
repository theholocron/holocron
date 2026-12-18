import { describe, expect, it } from "vitest";

import { foldConstantConditions } from "./fold-constant-conditions.js";

const fold = (...lines: string[]): string => foldConstantConditions(lines.join("\n"));

describe("foldConstantConditions", () => {
	it("drops a condition that is always true, a step keeping its list marker on the next key", () => {
		expect(
			fold(
				"jobs:",
				"  a:",
				"    if: ${{ '' == '' }}",
				"    steps:",
				"      - if: ${{ 'a' != 'b' }}",
				"        run: one",
				"      - if: ${{ 'it''s' == 'it''s' }}",
				"        run: two"
			)
		).toBe(["jobs:", "  a:", "    steps:", "      - run: one", "      - run: two"].join("\n"));
	});

	it("removes a step that can never run, whichever key the if is on, and the blank line it leaves behind", () => {
		expect(
			fold(
				"    steps:",
				"      - run: keep",
				"",
				"      - run: pnpm build",
				"        name: Build",
				"        if: ${{ false == true }}",
				"",
				"      - if: ${{ 3 != 3 }}",
				"        run: gone",
				"",
				"      # about the next step",
				"      - run: last"
			)
		).toBe(["    steps:", "      - run: keep", "", "      # about the next step", "      - run: last"].join("\n"));
	});

	it("leaves no blank line right after the key when the first step of a list is the one removed", () => {
		expect(fold("    steps:", "      - uses: a", "        if: ${{ 'a' == 'b' }}", "", "      - run: next")).toBe(
			["    steps:", "      - run: next"].join("\n")
		);
	});

	it("removes an owner that is the first thing in the text", () => {
		expect(fold("  only:", "    if: ${{ 'a' == 'b' }}")).toBe("");
	});

	it("removes a job that can never run, and leaves one another job needs, with `if: false`", () => {
		const jobs = (needs: string): string =>
			fold(
				"jobs:",
				"  first:",
				"    runs-on: x",
				"",
				"  second:",
				"    name: Second",
				"    if: ${{ 'a' == 'b' }}",
				"    steps:",
				"      - run: never",
				"",
				"  third:",
				`    ${needs}`,
				"    runs-on: x"
			);
		expect(jobs("name: Third")).toBe(
			["jobs:", "  first:", "    runs-on: x", "", "  third:", "    name: Third", "    runs-on: x"].join("\n")
		);
		for (const needs of ["needs: second", "needs: [first, second]", "env: ${{ needs.second.outputs.x }}"]) {
			expect(jobs(needs)).toContain("    if: false\n");
		}
		expect(jobs("needs:\n      - second")).toContain("    if: false\n");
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
