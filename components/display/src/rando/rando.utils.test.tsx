import { describe, expect, it } from "vitest";

import { getInitials } from "./rando.utils";

describe("getInitials", () => {
	it("uses the first and the last word", () => {
		expect(getInitials("Eleanor Sanchez")).toBe("ES");
		expect(getInitials("mary jane watson")).toBe("MW");
	});

	it("uses one letter for one word", () => {
		expect(getInitials("Cher")).toBe("C");
	});

	it("ignores extra spaces and gives nothing for no name", () => {
		expect(getInitials("  Baz   Quux ")).toBe("BQ");
		expect(getInitials("")).toBe("");
	});
});
