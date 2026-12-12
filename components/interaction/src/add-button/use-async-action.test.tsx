import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useAsyncAction } from "./use-async-action";

describe("useAsyncAction", () => {
	afterEach(() => vi.useRealTimers());

	it("reports success for the length of the timeout", async () => {
		vi.useFakeTimers();
		const { result } = renderHook(() => useAsyncAction(() => Promise.resolve(), undefined, 100));

		await act(() => result.current.run());
		expect(result.current.isSuccess).toBe(true);

		act(() => vi.advanceTimersByTime(100));
		expect(result.current.isSuccess).toBe(false);
	});

	it("hands a failure to onError", async () => {
		const onError = vi.fn();
		const { result } = renderHook(() => useAsyncAction(() => Promise.reject("nope"), onError, 100));

		await act(() => result.current.run());

		expect(result.current).toMatchObject({ isLoading: false, isSuccess: false });
		expect(onError).toHaveBeenCalledWith(new Error("nope"));
	});
});
