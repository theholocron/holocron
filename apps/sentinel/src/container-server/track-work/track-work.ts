import type { DrainResult, WorkTracker } from "./track-work.type.js";

/**
 * Keeps count of the work a handler starts after it has answered, so a container can wait for it before it stops.
 *
 * A promise that rejects does not reject here: the rejection goes to `onError` (the handler logs its own failures, so
 * this is the last place one can land) and the promise stops counting, which keeps `drain()` from throwing on a failed
 * run.
 *
 * @param onError - Told of a rejection, with the reason. Optional.
 */
export function createWorkTracker(onError?: (error: unknown) => void): WorkTracker {
	const work = new Set<Promise<void>>();

	return {
		waitUntil(promise) {
			const tracked: Promise<void> = Promise.resolve(promise)
				.then(
					() => undefined,
					(error: unknown) => {
						onError?.(error);
					}
				)
				.finally(() => {
					work.delete(tracked);
				});
			work.add(tracked);
		},

		pending() {
			return work.size;
		},

		async drain(timeoutMs): Promise<DrainResult> {
			const deadline = Date.now() + timeoutMs;
			while (work.size > 0) {
				const left = deadline - Date.now();
				if (left <= 0) return { drained: false, pending: work.size };

				let timer: NodeJS.Timeout | undefined;
				const timedOut = await Promise.race([
					Promise.all([...work]).then(() => false),
					new Promise<boolean>((resolve) => {
						timer = setTimeout(() => resolve(true), left);
					}),
				]);
				clearTimeout(timer);
				if (timedOut) return { drained: false, pending: work.size };
			}
			return { drained: true, pending: 0 };
		},
	};
}
