import { describe, expect, it } from "vitest";

import { replaceVariants } from "./replace-variants.js";

describe("replaceVariants", () => {
	it("replaces every variant", () => {
		expect(
			replaceVariants("a-b A_B", [
				["a-b", "x-y"],
				["A_B", "X_Y"],
			])
		).toBe("x-y X_Y");
	});

	it("never searches text a replacement wrote", () => {
		const out = replaceVariants("node-template @o/node-template", [["node-template", "node-template-proof-1"]]);
		expect(out).toBe("node-template-proof-1 @o/node-template-proof-1");
	});

	it("takes the longest search string first", () => {
		const out = replaceVariants("@theholocron/node-template", [
			["node-template", "n"],
			["@theholocron/node-template", "@org/n"],
		]);
		expect(out).toBe("@org/n");
	});

	it("escapes regex characters and ignores empty searches", () => {
		expect(
			replaceVariants("a.b axb", [
				["a.b", "z"],
				["", "q"],
			])
		).toBe("z axb");
	});

	it("keeps the first replacement of a search string listed twice", () => {
		expect(
			replaceVariants("a", [
				["a", "first"],
				["a", "second"],
			])
		).toBe("first");
	});

	it("returns content unchanged with no variants", () => {
		expect(replaceVariants("abc", [])).toBe("abc");
	});
});
