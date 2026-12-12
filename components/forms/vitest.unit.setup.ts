import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// jsdom has neither `matchMedia` nor `ResizeObserver`, which Tamagui reads, and does not scroll.
vi.stubGlobal(
	"matchMedia",
	(query: string) =>
		({
			addEventListener: vi.fn(),
			addListener: vi.fn(),
			dispatchEvent: vi.fn(),
			matches: false,
			media: query,
			onchange: null,
			removeEventListener: vi.fn(),
			removeListener: vi.fn(),
		}) satisfies MediaQueryList
);
vi.stubGlobal(
	"ResizeObserver",
	class {
		disconnect() {}
		observe() {}
		unobserve() {}
	}
);
Element.prototype.scrollIntoView = vi.fn();

afterEach(cleanup);
