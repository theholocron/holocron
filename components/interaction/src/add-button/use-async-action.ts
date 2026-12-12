import * as React from "react";

import { toError } from "./add-button.utils";

/** Work that may be asynchronous. */
export type AsyncAction = () => void | Promise<void>;

/** Receives what an action threw or rejected with. */
export type AsyncErrorHandler = (error: Error) => void;

/**
 * Runs an action that may be asynchronous and tracks how it went.
 *
 * @param action - The work to do.
 * @param onError - Called with the error when `action` throws or rejects.
 * @param timeout - How long in milliseconds `isSuccess` stays `true` after a success.
 * @returns `isLoading`, `isSuccess` and `run()`.
 */
export function useAsyncAction(action: AsyncAction, onError: AsyncErrorHandler | undefined, timeout: number) {
	const [isLoading, setIsLoading] = React.useState(false);
	const [isSuccess, setIsSuccess] = React.useState(false);
	const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

	// Do not leave the success timer running after the caller is removed.
	React.useEffect(() => () => clearTimeout(timer.current), []);

	const run = async () => {
		clearTimeout(timer.current);
		setIsLoading(true);
		setIsSuccess(false);

		try {
			await action();
			setIsSuccess(true);
			timer.current = setTimeout(() => setIsSuccess(false), timeout);
		} catch (error) {
			onError?.(toError(error));
		} finally {
			setIsLoading(false);
		}
	};

	return { isLoading, isSuccess, run };
}
