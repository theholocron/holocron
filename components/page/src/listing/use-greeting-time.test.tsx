import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useGreetingTime } from "./use-greeting-time.tsx";

describe("useGreetingTime", () => {
	it("title-cases the part of the day", () => {
		const { result } = renderHook(() => useGreetingTime(new Date(2024, 0, 1, 20)));

		expect(result.current.timeOfDay).toBe("Evening");
		expect(result.current.Icon).toBeTypeOf("function");
	});

	it("uses the current time without a date", () => {
		const { result } = renderHook(() => useGreetingTime());

		expect(["Morning", "Afternoon", "Evening"]).toContain(result.current.timeOfDay);
	});
});
