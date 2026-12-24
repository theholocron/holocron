import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PENDING_ATTR } from "../system-scheme/system-scheme.utils";
import { useSystemDark } from "./use-system-dark";

interface FakeQuery {
	matches: boolean;
	addEventListener: (type: "change", listener: () => void) => void;
	removeEventListener: (type: "change", listener: () => void) => void;
}

describe("useSystemDark", () => {
	let query: FakeQuery;
	let listeners: Set<() => void>;

	beforeEach(() => {
		listeners = new Set();
		query = {
			matches: false,
			addEventListener: (_type, listener) => listeners.add(listener),
			removeEventListener: (_type, listener) => listeners.delete(listener),
		};
		vi.stubGlobal("matchMedia", () => query);
		document.documentElement.setAttribute(PENDING_ATTR, "");
	});

	afterEach(() => {
		document.documentElement.removeAttribute(PENDING_ATTR);
		document.cookie = "scheme-test=; path=/; max-age=0";
		vi.unstubAllGlobals();
	});

	it("starts from the hint", () => {
		const { result } = renderHook(() => useSystemDark({ cookieName: "scheme-test", enabled: false, hint: "dark" }));

		expect(result.current).toBe(true);
	});

	it("watches nothing while it is disabled", () => {
		renderHook(() => useSystemDark({ cookieName: "scheme-test", enabled: false }));

		expect(listeners.size).toBe(0);
		expect(document.documentElement).toHaveAttribute(PENDING_ATTR);
		expect(document.cookie).not.toContain("scheme-test=");
	});

	it("follows the system, remembers the scheme and reveals the page", () => {
		query.matches = true;
		const { result } = renderHook(() => useSystemDark({ cookieName: "scheme-test", enabled: true }));

		expect(result.current).toBe(true);
		expect(document.cookie).toContain("scheme-test=dark");
		expect(document.documentElement).not.toHaveAttribute(PENDING_ATTR);
	});

	it("follows a change of the system scheme", () => {
		const { result } = renderHook(() => useSystemDark({ cookieName: "scheme-test", enabled: true }));
		expect(result.current).toBe(false);
		expect(document.cookie).toContain("scheme-test=light");

		act(() => {
			query.matches = true;
			for (const listener of listeners) listener();
		});

		expect(result.current).toBe(true);
		expect(document.cookie).toContain("scheme-test=dark");
	});

	it("stops watching when it unmounts", () => {
		const { unmount } = renderHook(() => useSystemDark({ cookieName: "scheme-test", enabled: true }));
		expect(listeners.size).toBe(1);

		unmount();

		expect(listeners.size).toBe(0);
	});
});
