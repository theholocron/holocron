import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { type RelatedNamesUser, useDisplayNames } from "./index";

const user = (first: string, last: string): RelatedNamesUser => ({ name: { first, last } });

describe("useDisplayNames", () => {
	it("returns nothing for nobody", () => {
		const { result } = renderHook(() => useDisplayNames([]));

		expect(result.current).toEqual({ count: 0, fullNames: [], names: "", remaining: 0 });
	});

	it("shows first names when everyone shares a last name", () => {
		const { result } = renderHook(() => useDisplayNames([user("Alice", "Smith"), user("Bob", "Smith")]));

		expect(result.current.fullNames).toEqual(["Alice", "Bob"]);
		expect(result.current.names).toBe("Alice, Bob");
		expect(result.current.remaining).toBe(0);
	});

	it("shows full names when last names differ", () => {
		const { result } = renderHook(() => useDisplayNames([user("Alice", "Smith"), user("Bob", "Jones")]));

		expect(result.current.fullNames).toEqual(["Alice Smith", "Bob Jones"]);
	});

	it("does not count a missing last name as a different one", () => {
		const { result } = renderHook(() => useDisplayNames([user("Alice", "Smith"), user("Bob", "")]));

		expect(result.current.fullNames).toEqual(["Alice", "Bob"]);
	});

	it("treats a first person with no last name as the odd one out when others have one", () => {
		const { result } = renderHook(() => useDisplayNames([user("Alice", ""), user("Bob", "Jones")]));

		expect(result.current.fullNames).toEqual(["Alice", "Bob Jones"]);
	});

	it("shortens to two names and counts the rest", () => {
		const { result } = renderHook(() =>
			useDisplayNames([user("A", "X"), user("B", "X"), user("C", "X"), user("D", "X"), user("E", "X")])
		);

		expect(result.current.count).toBe(5);
		expect(result.current.names).toBe("A, B");
		expect(result.current.remaining).toBe(3);
		expect(result.current.fullNames).toHaveLength(5);
	});
});
