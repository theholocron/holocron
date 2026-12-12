import "@testing-library/jest-dom/vitest";

import { vi } from "vitest";

// jsdom has no `matchMedia` or `ResizeObserver`, which Tamagui reads.
Object.defineProperty(window, "matchMedia", {
	value: (query: string) => ({
		addEventListener: vi.fn(),
		addListener: vi.fn(),
		dispatchEvent: vi.fn(),
		matches: false,
		media: query,
		onchange: null,
		removeEventListener: vi.fn(),
		removeListener: vi.fn(),
	}),
	writable: true,
});

class ResizeObserverStub {
	disconnect() {}
	observe() {}
	unobserve() {}
}
window.ResizeObserver = ResizeObserverStub;
