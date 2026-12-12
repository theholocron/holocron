import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useLoadingState } from "./use-loading-state";

describe("useLoadingState", () => {
	it("starts off and can be turned on", () => {
		const { result } = renderHook(() => useLoadingState());
		expect(result.current.isLoading).toBe(false);

		act(() => result.current.setLoading(true));

		expect(result.current.isLoading).toBe(true);
	});
});
