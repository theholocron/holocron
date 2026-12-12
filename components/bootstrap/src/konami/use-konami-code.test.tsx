import { act, fireEvent, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useKonamiCode } from "./use-konami-code";

const CODE = [
	"ArrowUp",
	"ArrowUp",
	"ArrowDown",
	"ArrowDown",
	"ArrowLeft",
	"ArrowRight",
	"ArrowLeft",
	"ArrowRight",
	"KeyB",
	"KeyA",
];

describe("useKonamiCode", () => {
	it("turns on once the whole code is typed", () => {
		const { result } = renderHook(() => useKonamiCode());
		expect(result.current).toBe(false);

		act(() => {
			for (const code of CODE) {
				fireEvent.keyDown(document, { code, key: code });
			}
		});

		expect(result.current).toBe(true);
	});
});
