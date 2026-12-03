import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("ora", () => {
	const spinner = { start: vi.fn(), stop: vi.fn() };
	spinner.start.mockImplementation(() => spinner);
	return { default: vi.fn(() => spinner) };
});

import ora from "ora";

import { startCommandProgress } from "./command-progress.js";
import type { WatchedInput } from "./command-progress.type.js";
import { createProgress, pauseCommandSpinner, setCommandSpinner, stopCommandSpinner, withSpinner } from "./progress.js";

const stream = {} as NodeJS.WriteStream;

/** A terminal input whose `setRawMode` records what it was called with. */
function terminalInput() {
	const calls: boolean[] = [];
	const original = vi.fn((mode: boolean) => {
		calls.push(mode);
		return "result";
	});
	const input: WatchedInput = { setRawMode: original };
	return { input, original, calls };
}

/** A fake spinner factory that records every spinner it made. */
function spinners() {
	const made: { start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }[] = [];
	const factory = vi.fn((_label: string, _stream: NodeJS.WriteStream) => {
		const spinner = { start: vi.fn(), stop: vi.fn() };
		made.push(spinner);
		return spinner;
	});
	return { made, factory };
}

const on = { enabled: () => true, stream, delayMs: 0 };

afterEach(() => {
	stopCommandSpinner();
	setCommandSpinner(undefined);
	vi.clearAllMocks();
});

describe("startCommandProgress", () => {
	it("draws nothing, and leaves raw mode alone, where progress is off", () => {
		const { factory } = spinners();
		const { input, original } = terminalInput();
		const handle = startCommandProgress("doctor secrets…", {
			enabled: () => false,
			stdin: input,
			spinner: factory,
		});
		handle.pause()();
		handle.stop();
		expect(factory).not.toHaveBeenCalled();
		expect(input.setRawMode).toBe(original);
	});

	it("draws at once, named for the command, on the stream it is given", () => {
		const { made, factory } = spinners();
		startCommandProgress("doctor secrets…", { ...on, stdin: {}, spinner: factory });
		expect(factory).toHaveBeenCalledWith("doctor secrets…", stream);
		expect(made[0]!.start).toHaveBeenCalledOnce();
	});

	it("stops for good, once however many times it is stopped", () => {
		const { made, factory } = spinners();
		const handle = startCommandProgress("x…", { ...on, stdin: {}, spinner: factory });
		handle.stop();
		handle.stop();
		expect(made[0]!.stop).toHaveBeenCalledOnce();
		expect(made).toHaveLength(1);
	});

	it("hides while paused and draws again on resume, with a new spinner", () => {
		const { made, factory } = spinners();
		const handle = startCommandProgress("x…", { ...on, stdin: {}, spinner: factory });
		const resume = handle.pause();
		expect(made[0]!.stop).toHaveBeenCalledOnce();
		resume();
		expect(made).toHaveLength(2);
		expect(made[1]!.start).toHaveBeenCalledOnce();
	});

	it("comes back only when the last of nested pauses is resumed", () => {
		const { made, factory } = spinners();
		const handle = startCommandProgress("x…", { ...on, stdin: {}, spinner: factory });
		const first = handle.pause();
		const second = handle.pause();
		first();
		expect(made).toHaveLength(1);
		second();
		expect(made).toHaveLength(2);
	});

	it("ignores a resume called twice, and one called after the command ended", () => {
		const { made, factory } = spinners();
		const handle = startCommandProgress("x…", { ...on, stdin: {}, spinner: factory });
		const resume = handle.pause();
		resume();
		resume();
		expect(made).toHaveLength(2);
		const late = handle.pause();
		handle.stop();
		late();
		expect(made).toHaveLength(2);
	});

	it("hides for a prompt, which turns raw mode on, and draws again when it turns it off", () => {
		const { made, factory } = spinners();
		const { input, calls } = terminalInput();
		startCommandProgress("x…", { ...on, stdin: input, spinner: factory });
		expect(input.setRawMode!(true)).toBe("result");
		expect(made[0]!.stop).toHaveBeenCalledOnce();
		expect(made).toHaveLength(1);
		input.setRawMode!(false);
		expect(made).toHaveLength(2);
		expect(calls).toEqual([true, false]);
	});

	it("treats a prompt that turns raw mode on twice as one, and one that never turned it on as nothing", () => {
		const { made, factory } = spinners();
		const { input } = terminalInput();
		startCommandProgress("x…", { ...on, stdin: input, spinner: factory });
		input.setRawMode!(false);
		expect(made).toHaveLength(1);
		input.setRawMode!(true);
		input.setRawMode!(true);
		input.setRawMode!(false);
		expect(made).toHaveLength(2);
	});

	it("puts the terminal's raw-mode switch back when it stops", () => {
		const { factory } = spinners();
		const { input, original } = terminalInput();
		const handle = startCommandProgress("x…", { ...on, stdin: input, spinner: factory });
		expect(input.setRawMode).not.toBe(original);
		handle.stop();
		expect(input.setRawMode).toBe(original);
	});

	it("leaves a stdin with no raw mode (a pipe) alone", () => {
		const { made, factory } = spinners();
		const input: WatchedInput = {};
		const handle = startCommandProgress("x…", { ...on, stdin: input, spinner: factory });
		expect(input.setRawMode).toBeUndefined();
		handle.stop();
		expect(made).toHaveLength(1);
	});

	it("stops the one before it when another starts", () => {
		const first = spinners();
		const second = spinners();
		startCommandProgress("a…", { ...on, stdin: {}, spinner: first.factory });
		startCommandProgress("b…", { ...on, stdin: {}, spinner: second.factory });
		expect(first.made[0]!.stop).toHaveBeenCalledOnce();
		expect(second.made[0]!.stop).not.toHaveBeenCalled();
	});

	it("steps aside for a step with a spinner of its own, and is back when it ends", async () => {
		const { made, factory } = spinners();
		startCommandProgress("x…", { ...on, stdin: {}, spinner: factory });
		await createProgress(
			() => {},
			() => true
		).run("a step…", async () => {
			expect(made[0]!.stop).toHaveBeenCalledOnce();
			expect(made).toHaveLength(1);
		});
		expect(made).toHaveLength(2);
	});

	it("steps aside for a withSpinner step, and is back when it ends, even when it throws", async () => {
		const { made, factory } = spinners();
		Object.defineProperty(process.stdout, "isTTY", { value: true, configurable: true });
		startCommandProgress("x…", { ...on, stdin: {}, spinner: factory });
		const step = { succeed: vi.fn(), fail: vi.fn(), start: vi.fn() };
		step.start.mockReturnValue(step);
		vi.mocked(ora).mockReturnValueOnce(step as never);
		await expect(
			withSpinner("step", async () => {
				throw new Error("boom");
			})
		).rejects.toThrow("boom");
		expect(made[0]!.stop).toHaveBeenCalledOnce();
		expect(made).toHaveLength(2);
		Object.defineProperty(process.stdout, "isTTY", { value: undefined, configurable: true });
	});

	it("uses ora on stderr and process.stdin by default", () => {
		const handle = startCommandProgress("x…", { enabled: () => true, delayMs: 0 });
		expect(ora).toHaveBeenCalledWith(
			expect.objectContaining({ text: "x…", stream: process.stderr, discardStdin: false })
		);
		handle.stop();
	});

	it("is off by default outside a terminal, which is where tests run", () => {
		const handle = startCommandProgress("x…");
		expect(ora).not.toHaveBeenCalled();
		handle.stop();
	});
});

describe("startCommandProgress delay", () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it("draws only once the command has run for a moment, 250 ms by default", () => {
		vi.useFakeTimers();
		const { made, factory } = spinners();
		startCommandProgress("x…", { enabled: () => true, stream, stdin: {}, spinner: factory });
		vi.advanceTimersByTime(249);
		expect(made).toHaveLength(0);
		vi.advanceTimersByTime(1);
		expect(made).toHaveLength(1);
	});

	it("never draws for a command that ends first", () => {
		vi.useFakeTimers();
		const { made, factory } = spinners();
		const handle = startCommandProgress("x…", { enabled: () => true, stream, stdin: {}, spinner: factory });
		handle.stop();
		vi.advanceTimersByTime(1000);
		expect(made).toHaveLength(0);
	});

	it("does not flash between two prompts: a pause that follows a resume cancels the redraw", () => {
		vi.useFakeTimers();
		const { made, factory } = spinners();
		const { input } = terminalInput();
		startCommandProgress("x…", { enabled: () => true, stream, stdin: input, spinner: factory, delayMs: 100 });
		vi.advanceTimersByTime(100);
		expect(made).toHaveLength(1);
		input.setRawMode!(true);
		input.setRawMode!(false);
		vi.advanceTimersByTime(50);
		input.setRawMode!(true);
		vi.advanceTimersByTime(500);
		expect(made).toHaveLength(1);
		input.setRawMode!(false);
		vi.advanceTimersByTime(100);
		expect(made).toHaveLength(2);
	});
});

describe("pauseCommandSpinner", () => {
	it("does nothing when no command spinner is running", () => {
		expect(() => pauseCommandSpinner()()).not.toThrow();
	});
});
