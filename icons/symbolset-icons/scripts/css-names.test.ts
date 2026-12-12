import { describe, expect, it } from "vitest";

import { parseCssNames } from "./css-names.ts";

describe("parseCssNames", () => {
	it("reads each class's character in file order", () => {
		const css =
			".ss-check:before,.ss-check.right:after{content:'✓'}.ss-up-arrow:before,.ss-up-arrow.right:after{content:''}";

		expect(parseCssNames(css)).toEqual([
			{ character: "✓", name: "check" },
			{ character: "", name: "up-arrow" },
		]);
	});

	it("keeps an astral character whole", () => {
		expect(parseCssNames(".ss-view:before,.ss-view.right:after{content:'\u{1f440}'}")).toEqual([
			{ character: "\u{1f440}", name: "view" },
		]);
	});

	it("skips rules that draw nothing and rules that are not icon classes", () => {
		const css = ".ss-icon,[class^='ss-']:before{content:'x'}\n.ss-empty:before,.ss-empty.right:after{content:''}";

		expect(parseCssNames(css)).toEqual([]);
	});

	it("reads a stylesheet a formatter rewrote with double quotes", () => {
		const css = '.ss-a:before,\n.ss-a.right:after {\n  content: "x"\n}';

		expect(parseCssNames(css)).toEqual([{ character: "x", name: "a" }]);
	});
});
