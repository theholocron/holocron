/** The outcome of waiting for work to finish. */
export interface DrainResult {
	/** `true` when every promise settled before the time ran out. */
	drained: boolean;
	/** How many had not settled when `drain()` returned. */
	pending: number;
}

/**
 * Work started after a response was sent, which a process has to wait for before it exits. On Vercel this is
 * `waitUntil` and the platform keeps the function alive; in a container nothing does, so the process keeps count.
 */
export interface WorkTracker {
	/** What `handleWebhookRequest()` takes as `waitUntil`: keeps the promise until it settles, whichever way it does. */
	waitUntil(promise: Promise<unknown>): void;
	/** How many promises have not settled. */
	pending(): number;
	/** Waits for every promise, including any added while waiting, for at most `timeoutMs`. */
	drain(timeoutMs: number): Promise<DrainResult>;
}
