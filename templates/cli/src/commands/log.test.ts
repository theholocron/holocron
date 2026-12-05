import { describe, expect, it, vi } from "vitest";

vi.mock("@/utils", () => ({ config: { get: vi.fn() } }));

import { isShown } from "./log.js";

describe("isShown", () => {
	it("shows a line at the selected level", () => {
		expect(isShown("info", "info")).toBe(true);
	});

	it("shows a more severe line than the selected level", () => {
		expect(isShown("error", "info")).toBe(true);
		expect(isShown("warn", "debug")).toBe(true);
	});

	it("hides a less severe line than the selected level", () => {
		expect(isShown("debug", "info")).toBe(false);
		expect(isShown("verbose", "warn")).toBe(false);
	});

	it("hides a level it does not know", () => {
		expect(isShown("silly", "debug")).toBe(false);
	});
});
