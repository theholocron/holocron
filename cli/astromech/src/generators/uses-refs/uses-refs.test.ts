import { describe, expect, it } from "vitest";

import { usesRefs } from "./uses-refs.js";

describe("usesRefs", () => {
	it("lists the uses of jobs and steps in order, and nothing for a line that only mentions one", () => {
		const text = [
			"jobs:",
			"  a:",
			"    uses: o/r/.github/workflows/x.yml@v1",
			"  b:",
			"    steps:",
			"      - uses: actions/checkout@v7 # pinned",
			"        name: Checkout",
			"      - name: Mention",
			"        run: echo uses: nothing",
			"      -   uses: ./.github/actions/local",
		].join("\n");
		expect(usesRefs(text)).toEqual([
			"o/r/.github/workflows/x.yml@v1",
			"actions/checkout@v7 # pinned",
			"./.github/actions/local",
		]);
		expect(usesRefs("")).toEqual([]);
	});
});
