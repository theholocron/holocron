import { beforeEach, describe, expect, it, vi } from "vitest";

import { withSpinner } from "./spinner.js";

const { spinner, ora } = vi.hoisted(() => {
	const spinner = { start: vi.fn(), succeed: vi.fn(), fail: vi.fn() };
	spinner.start.mockReturnValue(spinner);
	return { spinner, ora: vi.fn(() => spinner) };
});

vi.mock("ora", () => ({ default: ora }));

beforeEach(() => {
	vi.clearAllMocks();
	spinner.start.mockReturnValue(spinner);
});

describe("withSpinner", () => {
	it("skips the spinner in non-TTY environments and returns the fn result", async () => {
		Object.defineProperty(process.stdout, "isTTY", { value: false, configurable: true });
		const result = await withSpinner("loading", async () => "done");
		expect(result).toBe("done");
		expect(ora).not.toHaveBeenCalled();
	});

	it("starts the spinner and marks it succeeded in TTY environments", async () => {
		Object.defineProperty(process.stdout, "isTTY", { value: true, configurable: true });
		const result = await withSpinner("loading", async () => 42);
		expect(result).toBe(42);
		expect(ora).toHaveBeenCalledWith("loading");
		expect(spinner.start).toHaveBeenCalledTimes(1);
		expect(spinner.succeed).toHaveBeenCalledTimes(1);
		expect(spinner.fail).not.toHaveBeenCalled();
	});

	it("calls spinner.fail and rethrows when fn throws in TTY", async () => {
		Object.defineProperty(process.stdout, "isTTY", { value: true, configurable: true });
		await expect(
			withSpinner("loading", async () => {
				throw new Error("boom");
			})
		).rejects.toThrow("boom");
		expect(spinner.fail).toHaveBeenCalledTimes(1);
		expect(spinner.succeed).not.toHaveBeenCalled();
	});
});
