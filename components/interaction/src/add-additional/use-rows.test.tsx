import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useRows } from "./use-rows";

describe("useRows", () => {
	it("starts with one row", () => {
		const { result } = renderHook(() => useRows());

		expect(result.current.ids).toEqual([0]);
	});

	it("appends and removes rows, never reusing an id", () => {
		const { result } = renderHook(() => useRows());

		act(() => result.current.add());
		act(() => result.current.remove(1));
		act(() => result.current.add());

		expect(result.current.ids).toEqual([0, 2]);
	});
});
