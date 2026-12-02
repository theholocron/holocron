import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { COMMAND_THREAD_MAX_LINES, commandThreadName, startCommandThread } from "./command-thread.js";
import type { CommandThreadDeps } from "./command-thread.type.js";

const agent = { actor: "agent", agent: "claude" } as const;

function setup(over: Partial<CommandThreadDeps> = {}) {
	const post = vi.fn(async (_lines: string[]) => {});
	const open = vi.fn(async (_name: string) => ({ post }));
	const deps: CommandThreadDeps = {
		actor: agent,
		mode: async () => "agents",
		open,
		now: () => Date.UTC(2026, 11, 2, 14, 5, 59),
		...over,
	};
	return { post, open, deps };
}

describe("commandThreadName", () => {
	it("names the command and the minute it started, in UTC", () => {
		expect(commandThreadName("sync specs", Date.UTC(2026, 11, 2, 14, 5, 59))).toBe(
			"holocron sync specs — 2026-12-02 14:05 UTC"
		);
	});
});

describe("startCommandThread", () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	it("opens a named thread and ends it with the final line", async () => {
		const { post, open, deps } = setup();
		const thread = startCommandThread("sync specs", deps);
		expect(await thread.finish("done")).toBe(true);
		expect(open).toHaveBeenCalledWith("holocron sync specs — 2026-12-02 14:05 UTC");
		expect(post).toHaveBeenCalledWith(["done"]);
	});

	it("posts lines that wait in one batch per window, then the rest with the final line", async () => {
		const { post, deps } = setup({ batchMs: 1000 });
		const thread = startCommandThread("sync specs", deps);
		thread.push("a");
		thread.push("b");
		await vi.advanceTimersByTimeAsync(1000);
		expect(post.mock.calls).toEqual([[["a", "b"]]]);
		thread.push("c");
		await thread.finish("end");
		expect(post.mock.calls[1]).toEqual([["c", "end"]]);
	});

	it("keeps lines that arrive before the thread is open", async () => {
		let opened!: () => void;
		const gate = new Promise<void>((resolve) => (opened = resolve));
		const post = vi.fn(async (_l: string[]) => {});
		const { deps } = setup({
			open: async () => {
				await gate;
				return { post };
			},
		});
		const thread = startCommandThread("sync specs", deps);
		thread.push("early");
		await vi.advanceTimersByTimeAsync(5000);
		expect(post).not.toHaveBeenCalled();
		opened();
		await vi.advanceTimersByTimeAsync(0);
		expect(post).toHaveBeenCalledWith(["early"]);
		await thread.finish("end");
	});

	it("takes a limited number of lines and says how many it left out", async () => {
		const { post, deps } = setup();
		const thread = startCommandThread("sync specs", deps);
		for (let i = 0; i < COMMAND_THREAD_MAX_LINES + 3; i++) thread.push(`l${i}`);
		await thread.finish("end");
		const last = post.mock.calls.at(-1)?.[0] as string[];
		expect(last.slice(-2)).toEqual(["… 3 more lines not shown", "end"]);
	});

	it("opens nothing for a human when the mode is agents, and nothing when it is off", async () => {
		const human = setup({ actor: { actor: "human" } });
		expect(await startCommandThread("x", human.deps).finish("end")).toBe(false);
		expect(human.open).not.toHaveBeenCalled();
		const off = setup({ mode: async () => "off" });
		expect(await startCommandThread("x", off.deps).finish("end")).toBe(false);
		expect(off.open).not.toHaveBeenCalled();
	});

	it("opens a thread for a human when the mode is all", async () => {
		const { open, deps } = setup({ actor: { actor: "human" }, mode: async () => "all" });
		expect(await startCommandThread("x", deps).finish("end")).toBe(true);
		expect(open).toHaveBeenCalled();
	});

	it("is not open when the setting, or the opening, fails or finds no provider", async () => {
		const failing = setup({ mode: async () => Promise.reject(new Error("no config")) });
		expect(await startCommandThread("x", failing.deps).finish("end")).toBe(false);
		const none = setup({ open: async () => undefined });
		expect(await startCommandThread("x", none.deps).finish("end")).toBe(false);
	});

	it("drops the lines of a thread that is not open, and survives a batch that fails to post", async () => {
		const none = setup({ open: async () => undefined, batchMs: 10 });
		const closed = startCommandThread("x", none.deps);
		closed.push("a");
		await vi.advanceTimersByTimeAsync(10);
		expect(await closed.finish("end")).toBe(false);

		const post = vi.fn(async (_l: string[]) => {
			throw new Error("rate limited");
		});
		const { deps } = setup({ open: async () => ({ post }), batchMs: 10 });
		const thread = startCommandThread("x", deps);
		thread.push("a");
		await vi.advanceTimersByTimeAsync(10);
		expect(post).toHaveBeenCalledTimes(1);
		expect(await thread.finish("end")).toBe(false);
	});
});
