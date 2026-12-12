import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CREATE_VALUE } from "./select.utils";
import { useSelect, type UseSelectOptions } from "./use-select";

const render = (settings: Partial<UseSelectOptions> = {}) =>
	renderHook((props: UseSelectOptions) => useSelect(props), {
		initialProps: { canCreate: true, options: ["Cat", "Dog"], ...settings },
	});

describe("useSelect", () => {
	it("filters while typing and goes back to the picked value on close", () => {
		const { result } = render({ defaultValue: "Cat" });

		act(() => result.current.type("Do"));
		expect(result.current.items).toEqual(["Dog"]);

		act(() => result.current.close());
		expect(result.current.search).toBe("Cat");
		expect(result.current.isOpen).toBe(false);
	});

	it("reports a picked option", () => {
		const onChange = vi.fn();
		const { result } = render({ onChange });

		act(() => result.current.submit("Dog"));

		expect(result.current.search).toBe("Dog");
		expect(onChange).toHaveBeenCalledWith("Dog");
	});

	it("adds a created option to the list", () => {
		const onChange = vi.fn();
		const { result } = render({ onChange });

		act(() => result.current.type("Emu"));
		expect(result.current.showCreate).toBe(true);
		expect(result.current.entries).toEqual(["Emu"].slice(0, 0).concat([CREATE_VALUE]));

		act(() => result.current.submit(CREATE_VALUE));

		expect(result.current.items).toEqual(["Cat", "Dog", "Emu"]);
		expect(result.current.showCreate).toBe(false);
		expect(onChange).toHaveBeenCalledWith("Emu");
	});

	it("follows the options it is given", () => {
		const { result, rerender } = render();

		rerender({ canCreate: false, options: ["Fox"] });

		expect(result.current.items).toEqual(["Fox"]);
	});

	it("moves the highlight with wrapping and does nothing with no entries", () => {
		const { result } = render({ canCreate: false });

		act(() => void result.current.press("ArrowDown"));
		expect(result.current.highlighted).toBe(0);
		act(() => void result.current.press("ArrowUp"));
		expect(result.current.highlighted).toBe(1);

		act(() => result.current.type("zzz"));
		act(() => void result.current.press("ArrowDown"));
		expect(result.current.highlighted).toBe(-1);
	});

	it("says whether it used the key", () => {
		const { result } = render({ canCreate: false });

		expect(result.current.press("Enter")).toBe(false);
		expect(result.current.press("Escape")).toBe(false);
		expect(result.current.press("ArrowDown")).toBe(true);
	});
});
