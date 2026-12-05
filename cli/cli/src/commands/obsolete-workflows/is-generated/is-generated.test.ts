import { describe, expect, it } from "vitest";

import { isGenerated } from "./is-generated.js";

describe("isGenerated", () => {
	it("is true when the generated-file header is in the first three lines", () => {
		expect(isGenerated("# AUTO-GENERATED — do not edit\nname: x")).toBe(true);
		expect(isGenerated("a\nb\n# AUTO-GENERATED")).toBe(true);
	});

	it("is false when the header is further down, or absent", () => {
		expect(isGenerated("a\nb\nc\nAUTO-GENERATED")).toBe(false);
		expect(isGenerated("name: x")).toBe(false);
	});
});
