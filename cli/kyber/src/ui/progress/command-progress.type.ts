/** A running command spinner, as {@link startCommandProgress} returns it. */
export interface CommandProgress {
	/** End the spinner for good and put the terminal's raw-mode switch back. Safe to call more than once. */
	stop(): void;
	/**
	 * Hide the spinner while something else owns the terminal (a prompt, a step with a spinner of its own) and return
	 * the function that draws it again. Pauses nest: it comes back when the last one is resumed. Resuming after {@link
	 * CommandProgress.stop}, or twice, does nothing.
	 */
	pause(): () => void;
}

/** The part of an ora spinner the command spinner uses. */
export interface CommandSpinner {
	/** Start drawing. */
	start(): unknown;
	/** Stop drawing and clear the line. */
	stop(): unknown;
}

/** The terminal input the command spinner watches for a prompt: `setRawMode` is only there on a terminal. */
export interface WatchedInput {
	/** Switches the terminal between line mode and raw mode, which every prompt does while it is asking. */
	setRawMode?: (mode: boolean) => unknown;
}

export interface CommandProgressOptions {
	/** Whether to draw at all. Default {@link progressEnabled}: a terminal, not CI, not switched off. */
	enabled?: () => boolean;
	/**
	 * Milliseconds to wait before drawing, at the start and after each pause, so a command that answers at once, or a
	 * prompt that follows another, never flashes it. Default 250. `0` draws at once.
	 */
	delayMs?: number;
	/** Where the spinner is drawn. Default `process.stderr`. */
	stream?: NodeJS.WriteStream;
	/** The terminal input to watch for a prompt. Default `process.stdin`. */
	stdin?: WatchedInput;
	/** Makes the spinner, drawing on `stream`. Default an ora spinner. A test passes its own. */
	spinner?: (label: string, stream: NodeJS.WriteStream) => CommandSpinner;
}
