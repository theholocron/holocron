import { describe, expect, it } from "vitest";

import { getListingStatus } from "./listing.page.utils.ts";

describe("getListingStatus", () => {
	it.each([
		[{ count: 0, error: "x", isLoading: true }, "loading"],
		[{ count: 0, error: "x", isLoading: false }, "error"],
		[{ count: 0, isLoading: false }, "empty"],
		[{ count: 1, isLoading: false }, "ready"],
	])("%o is %s", (state, expected) => {
		expect(getListingStatus(state)).toBe(expected);
	});
});
