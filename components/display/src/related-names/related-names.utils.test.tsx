import { describe, expect, it } from "vitest";

import { getDisplayNames } from "./related-names.utils";

describe("getDisplayNames", () => {
	it("uses first names when the last name is shared, and counts who is left out", () => {
		const users = ["Alice", "Bob", "Cy"].map((first) => ({ name: { first, last: "Smith" } }));

		expect(getDisplayNames(users)).toEqual({
			count: 3,
			fullNames: ["Alice", "Bob", "Cy"],
			names: "Alice, Bob",
			remaining: 1,
		});
	});
});
