import ora from "ora";

import type { CommandProgress, CommandProgressOptions, CommandSpinner } from "./command-progress.type.js";
import { progressEnabled, setCommandSpinner, stopCommandSpinner } from "./progress.js";

/** An ora spinner drawing on `stream`, which leaves the terminal's input alone. */
function oraSpinner(label: string, stream: NodeJS.WriteStream): CommandSpinner {
	return ora({ text: label, stream, discardStdin: false });
}

/** How long a command runs before its spinner is drawn, and how long it waits to come back after a pause. */
const DEFAULT_DELAY_MS = 250;

/**
 * A spinner for a whole command: it is drawn once the command has run for a moment (250 ms), so the silent start
 * (config, credentials, plugins, the first vendor call) shows that something is happening and a command that answers
 * at once shows nothing, and it stays through the command's own output, which ora draws around. It steps aside
 * whenever something else owns the terminal and comes back after:
 *
 * - **A prompt or a wait for Enter.** Both put the terminal in raw mode, so the spinner watches `setRawMode`
 *   (`process.stdin`) and is hidden while it is on. Nothing else needs to know the spinner exists.
 * - **A step with a spinner of its own** ({@link createProgress}, {@link withSpinner}), so two never draw at once.
 *
 * It draws only where {@link progressEnabled} says a person is watching (a terminal, not CI, not `--quiet` or `--log`),
 * and does nothing otherwise. A command that runs a child process with the terminal inherited must not have one: the
 * child's output is invisible to it (see the CLI's `PROGRESS_EXEMPT`).
 *
 * Only one runs at a time: starting another stops the first.
 *
 * @param label - What the command is doing, `doctor secrets…`.
 * @param options - Test seams: whether to draw, where, the input to watch, the spinner to draw.
 */
export function startCommandProgress(label: string, options: CommandProgressOptions = {}): CommandProgress {
	stopCommandSpinner();
	if (!(options.enabled ?? progressEnabled)()) return { stop() {}, pause: () => () => {} };
	const stream = options.stream ?? process.stderr;
	const stdin = options.stdin ?? process.stdin;
	const makeSpinner = options.spinner ?? oraSpinner;

	const delay = options.delayMs ?? DEFAULT_DELAY_MS;

	let spinner: CommandSpinner | undefined;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let paused = 0;
	let ended = false;
	// Called only from `schedule`, which has checked the state, or by its timer, which a pause or a stop cancels.
	const draw = (): void => {
		timer = undefined;
		spinner = makeSpinner(label, stream);
		spinner.start();
	};
	// Drawn after `delay`, or at once when it is 0. The timer never keeps the process alive.
	const schedule = (): void => {
		if (ended || paused > 0 || spinner || timer) return;
		if (delay <= 0) return draw();
		timer = setTimeout(draw, delay);
		timer.unref();
	};
	const hide = (): void => {
		clearTimeout(timer);
		timer = undefined;
		spinner?.stop();
		spinner = undefined;
	};

	const handle: CommandProgress = {
		stop() {
			if (ended) return;
			ended = true;
			hide();
			if (original) stdin.setRawMode = original;
			setCommandSpinner(undefined);
		},
		pause() {
			paused++;
			hide();
			let resumed = false;
			return () => {
				if (resumed) return;
				resumed = true;
				paused--;
				schedule();
			};
		},
	};

	// Every prompt turns raw mode on while it asks and off when it is answered; the spinner is hidden in between.
	const original = stdin.setRawMode;
	if (original) {
		let resume: (() => void) | undefined;
		stdin.setRawMode = function (mode: boolean) {
			if (mode) resume ??= handle.pause();
			const result = original.call(stdin, mode);
			if (!mode) {
				resume?.();
				resume = undefined;
			}
			return result;
		};
	}

	setCommandSpinner(handle);
	schedule();
	return handle;
}
