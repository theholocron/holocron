import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useIconGallery } from "./use-icon-gallery";

const sets = {
	one: { names: ["arrow", "box"], sprite: "" },
	two: { names: ["dot"], sprite: "" },
};

describe("useIconGallery", () => {
	it("lists every set and icon with no query", () => {
		const { result } = renderHook(() => useIconGallery(sets));

		expect(result.current.matches).toBe(3);
		expect(result.current.sections.map((section) => section.id)).toEqual(["one", "two"]);
	});

	it("keeps the sets that have a match, with their matches", () => {
		const { result } = renderHook(() => useIconGallery(sets));

		act(() => {
			result.current.setQuery("arr");
		});

		expect(result.current.query).toBe("arr");
		expect(result.current.matches).toBe(1);
		expect(result.current.sections).toEqual([{ id: "one", names: ["arrow"], total: 2 }]);
	});

	it("has no section when nothing matches", () => {
		const { result } = renderHook(() => useIconGallery(sets));

		act(() => {
			result.current.setQuery("zzz");
		});

		expect(result.current.sections).toEqual([]);
		expect(result.current.matches).toBe(0);
	});
});
