import { describe, expect, it, vi } from "vitest";

import { createWorkTracker } from "./track-work.js";

/** A promise a test settles by hand. */
function deferred<T = void>() {
	let resolve!: (value: T) => void;
	let reject!: (reason: unknown) => void;
	const promise = new Promise<T>((res, rej) => {
		resolve = res;
		reject = rej;
	});
	return { promise, resolve, reject };
}

describe("createWorkTracker", () => {
	it("counts a promise until it settles", async () => {
		const tracker = createWorkTracker();
		const work = deferred();
		tracker.waitUntil(work.promise);
		expect(tracker.pending()).toBe(1);

		work.resolve();
		await tracker.drain(1_000);
		expect(tracker.pending()).toBe(0);
	});

	it("drains at once when nothing is running", async () => {
		expect(await createWorkTracker().drain(1_000)).toEqual({ drained: true, pending: 0 });
	});

	it("waits for every promise, including one added while it waits", async () => {
		const tracker = createWorkTracker();
		const first = deferred();
		const second = deferred();
		tracker.waitUntil(first.promise);

		const drained = tracker.drain(5_000);
		tracker.waitUntil(second.promise);
		first.resolve();
		await Promise.resolve();
		second.resolve();

		expect(await drained).toEqual({ drained: true, pending: 0 });
	});

	it("gives up after the time and says how many were left", async () => {
		const tracker = createWorkTracker();
		tracker.waitUntil(new Promise<void>(() => undefined));
		tracker.waitUntil(new Promise<void>(() => undefined));

		expect(await tracker.drain(20)).toEqual({ drained: false, pending: 2 });
	});

	it("returns without waiting when the time is already up", async () => {
		const tracker = createWorkTracker();
		tracker.waitUntil(new Promise<void>(() => undefined));
		expect(await tracker.drain(0)).toEqual({ drained: false, pending: 1 });
	});

	it("does not reject on a failed promise: it tells onError and stops counting it", async () => {
		const onError = vi.fn();
		const tracker = createWorkTracker(onError);
		const boom = new Error("boom");
		tracker.waitUntil(Promise.reject(boom));

		expect(await tracker.drain(1_000)).toEqual({ drained: true, pending: 0 });
		expect(onError).toHaveBeenCalledWith(boom);
	});

	it("copes with a failed promise and no onError", async () => {
		const tracker = createWorkTracker();
		tracker.waitUntil(Promise.reject(new Error("quiet")));
		expect(await tracker.drain(1_000)).toEqual({ drained: true, pending: 0 });
	});
});
