import { afterEach, describe, expect, it, vi } from "vitest";

describe("loadSdk", () => {
	afterEach(() => {
		vi.doUnmock("@fullstory/browser");
		vi.resetModules();
	});

	it("loads the SDK once and returns the same module", async () => {
		vi.doMock("@fullstory/browser", () => ({ init: vi.fn() }));
		const { loadSdk } = await import("./load-sdk");

		expect(await loadSdk()).toBeDefined();
		expect(await loadSdk()).toBe(await loadSdk());
	});

	it("resolves to undefined when the SDK is not installed", async () => {
		vi.doMock("@fullstory/browser", () => {
			throw new Error("Cannot find package");
		});
		const { loadSdk } = await import("./load-sdk");

		expect(await loadSdk()).toBeUndefined();
	});
});
