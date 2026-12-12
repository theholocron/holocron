import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useIconAccessibility } from "./use-icon-accessibility";

describe("useIconAccessibility", () => {
	it("gives an id and hides an unnamed icon", () => {
		const { result } = renderHook(() => useIconAccessibility(undefined, undefined, undefined));

		expect(result.current.titleId).not.toBe("");
		expect(result.current.attributes).toEqual({ "aria-hidden": true });
	});

	it("points a titled icon at its <title>", () => {
		const { result } = renderHook(() => useIconAccessibility("Saved", undefined, undefined));

		expect(result.current.attributes).toEqual({ "aria-labelledby": result.current.titleId, role: "img" });
	});

	it("keeps its id across renders", () => {
		const { result, rerender } = renderHook(() => useIconAccessibility("Saved", undefined, undefined));
		const first = result.current.titleId;

		rerender();
		expect(result.current.titleId).toBe(first);
	});
});
