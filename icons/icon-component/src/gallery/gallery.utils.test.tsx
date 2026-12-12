import { describe, expect, it } from "vitest";

import { filterNames } from "./gallery.utils";

describe("filterNames", () => {
	const names = ["arrow", "Box", "up-arrow"];

	it("keeps every name for an empty or blank query", () => {
		expect(filterNames(names, "")).toEqual(names);
		expect(filterNames(names, "   ")).toEqual(names);
	});

	it("matches a part of a name, ignoring case and the spaces around the query", () => {
		expect(filterNames(names, " ARR ")).toEqual(["arrow", "up-arrow"]);
		expect(filterNames(names, "box")).toEqual(["Box"]);
	});

	it("returns nothing when no name matches", () => {
		expect(filterNames(names, "zzz")).toEqual([]);
	});

	it("returns a copy", () => {
		expect(filterNames(names, "")).not.toBe(names);
	});
});
