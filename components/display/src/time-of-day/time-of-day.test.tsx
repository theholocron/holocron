import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TIME_OF_DAY_DEFAULT_TEXT, useGetTimeOfDay } from "./index";

const at = (hour: number) => new Date(2024, 0, 1, hour, 0, 0, 0);

describe("useGetTimeOfDay", () => {
	it.each([
		[0, "morning"],
		[10, "morning"],
		[11, "afternoon"],
		[17, "afternoon"],
		[18, "evening"],
		[23, "evening"],
	])("reads hour %i as %s", (hour, expected) => {
		const { result } = renderHook(() => useGetTimeOfDay(at(hour)));

		expect(result.current).toBe(expected);
	});

	it("uses the current time with no date", () => {
		const { result } = renderHook(() => useGetTimeOfDay());

		expect(["morning", "afternoon", "evening"]).toContain(result.current);
	});

	it("follows a new date", () => {
		const { result, rerender } = renderHook(({ date }) => useGetTimeOfDay(date), { initialProps: { date: at(5) } });

		expect(result.current).toBe("morning");
		rerender({ date: at(20) });
		expect(result.current).toBe("evening");
	});

	it("names the neutral default", () => {
		expect(TIME_OF_DAY_DEFAULT_TEXT).toBe("Day");
	});
});
