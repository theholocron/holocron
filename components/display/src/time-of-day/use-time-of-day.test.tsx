import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useGetTimeOfDay } from "./use-time-of-day";

describe("useGetTimeOfDay", () => {
	it.each([
		[8, "morning"],
		[14, "afternoon"],
		[20, "evening"],
	])("names hour %i", (hour, expected) => {
		const { result } = renderHook(() => useGetTimeOfDay(new Date(2024, 0, 1, hour)));

		expect(result.current).toBe(expected);
	});
});
