import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useRelatedNames } from "./use-related-names";

const users = ["Alice", "Bob", "Cy"].map((first) => ({ name: { first, last: "Smith" } }));

describe("useRelatedNames", () => {
	it("shows two names and offers the rest", () => {
		const { result } = renderHook(() => useRelatedNames(users));

		expect(result.current.text).toBe("Alice, Bob");
		expect(result.current.toggleLabel).toBe("and 1 more");
	});

	it("shows everyone after a toggle, and back again", () => {
		const { result } = renderHook(() => useRelatedNames(users));

		act(() => result.current.toggle());
		expect(result.current.text).toBe("Alice, Bob, Cy");
		expect(result.current.toggleLabel).toBe("Show less");

		act(() => result.current.toggle());
		expect(result.current.text).toBe("Alice, Bob");
	});

	it("offers no toggle when there is nobody left", () => {
		const { result } = renderHook(() => useRelatedNames(users.slice(0, 2)));

		expect(result.current.toggleLabel).toBeNull();
	});
});
