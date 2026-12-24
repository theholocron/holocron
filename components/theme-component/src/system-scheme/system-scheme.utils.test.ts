import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
	DEFAULT_SCHEME_COOKIE,
	parseScheme,
	PENDING_ATTR,
	PENDING_CSS,
	REVEAL_FALLBACK_MS,
	systemSchemeScript,
} from "./system-scheme.utils";

describe("parseScheme", () => {
	it("accepts only light and dark", () => {
		expect(parseScheme("light")).toBe("light");
		expect(parseScheme("dark")).toBe("dark");
		expect(parseScheme("system")).toBeUndefined();
		expect(parseScheme(undefined)).toBeUndefined();
	});
});

describe("the constants", () => {
	it("hides the body only while the page is pending", () => {
		expect(PENDING_CSS).toBe(`html[${PENDING_ATTR}] body{visibility:hidden}`);
	});

	it("reveals the page after three seconds at most", () => {
		expect(REVEAL_FALLBACK_MS).toBe(3000);
	});

	it("names a cookie by default", () => {
		expect(DEFAULT_SCHEME_COOKIE).toBe("theme-scheme");
	});
});

describe("systemSchemeScript", () => {
	const run = (hint: "dark" | "light" | undefined) => {
		new Function(systemSchemeScript(hint))();
	};

	beforeEach(() => {
		vi.useFakeTimers();
		vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("dark"), media: query }));
	});

	afterEach(() => {
		document.documentElement.removeAttribute(PENDING_ATTR);
		vi.useRealTimers();
		vi.unstubAllGlobals();
	});

	it("marks the page pending when the system scheme differs from the hint", () => {
		run("light");

		expect(document.documentElement).toHaveAttribute(PENDING_ATTR);
	});

	it("marks the page pending when there is no hint", () => {
		run(undefined);

		expect(document.documentElement).toHaveAttribute(PENDING_ATTR);
	});

	it("leaves the page alone when the hint is right", () => {
		run("dark");

		expect(document.documentElement).not.toHaveAttribute(PENDING_ATTR);
	});

	it("reveals the page by itself after the timeout, so a stalled hydration never leaves it blank", () => {
		run("light");
		vi.advanceTimersByTime(REVEAL_FALLBACK_MS - 1);

		expect(document.documentElement).toHaveAttribute(PENDING_ATTR);

		vi.advanceTimersByTime(1);

		expect(document.documentElement).not.toHaveAttribute(PENDING_ATTR);
	});

	it("never throws, even without matchMedia", () => {
		vi.stubGlobal("matchMedia", undefined);

		expect(() => run("light")).not.toThrow();
		expect(document.documentElement).not.toHaveAttribute(PENDING_ATTR);
	});
});
