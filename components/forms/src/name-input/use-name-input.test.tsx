import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useNameInput } from "./use-name-input";

describe("useNameInput", () => {
	it("starts from the user and falls back to empty values", () => {
		const { result } = renderHook(() => useNameInput({ onChange: vi.fn(), user: { name: { first: "Leia" } } }));

		expect(result.current.first).toBe("Leia");
		expect(result.current.last).toBe("");
	});

	it("starts empty for a user with no name", () => {
		const { result } = renderHook(() => useNameInput({ onChange: vi.fn(), user: {} }));

		expect(result.current.first).toBe("");
	});

	it("stores a change and reports it with the index", () => {
		const onChange = vi.fn();
		const { result } = renderHook(() => useNameInput({ index: 2, onChange, user: {} }));

		act(() => result.current.change("name.last", "Organa"));

		expect(result.current.last).toBe("Organa");
		expect(onChange).toHaveBeenCalledWith("name.last", "Organa", 2);
	});
});
