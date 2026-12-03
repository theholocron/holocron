import { isCI } from "@theholocron/env-utils/lookup";
import ora, { type Ora } from "ora";

import type { CommandProgress } from "./command-progress.type.js";
import type { Progress, ProgressListener } from "./progress.type.js";

/**
 * Runs `fn`, showing an ora spinner for its duration in TTY environments.
 * In non-TTY environments (CI, pipes, tests) the spinner is skipped entirely.
 */
export async function withSpinner<T>(label: string, fn: () => Promise<T>): Promise<T> {
	if (!process.stdout.isTTY) {
		return fn();
	}
	const resume = pauseCommandSpinner();
	const spinner = ora(label).start();
	try {
		const result = await fn();
		spinner.succeed();
		return result;
	} catch (err) {
		spinner.fail();
		throw err;
	} finally {
		resume();
	}
}

let allowed = true;
let commandSpinner: CommandProgress | undefined;

/**
 * Registers the command-wide spinner ({@link startCommandProgress}) so a step that draws its own, {@link createProgress}
 * or {@link withSpinner}, can pause it and the two never draw at once. Pass `undefined` to forget it.
 *
 * @param handle - The command spinner, or `undefined` when it has ended.
 */
export function setCommandSpinner(handle: CommandProgress | undefined): void {
	commandSpinner = handle;
}

/** Ends the command-wide spinner if one is running. */
export function stopCommandSpinner(): void {
	commandSpinner?.stop();
}

/**
 * Hides the command-wide spinner, if one is running, while a step draws its own, and returns what draws it again. With
 * none running it returns a function that does nothing.
 */
export function pauseCommandSpinner(): () => void {
	return commandSpinner?.pause() ?? (() => {});
}
let defaultListener: ProgressListener | undefined;

/** Turn progress off for the run (`--quiet`, `--log`), so nothing extra shares the terminal with what those print. */
export function allowProgress(on: boolean): void {
	allowed = on;
}

/**
 * Hooks `listener` into every step that does not pass its own, such as a notice that a request is being sent again.
 * Called once at start-up, so each call site stays a plain {@link createProgress} or {@link withProgress}. Pass
 * `undefined` to take it off again.
 */
export function setProgressListener(listener: ProgressListener | undefined): void {
	defaultListener = listener;
}

/**
 * Whether to draw a progress line: only when a person is watching a terminal (stdout and stderr both), not in CI, and not
 * switched off. Everywhere else the output stays the plain line-per-step text that scripts and the docs rely on.
 *
 * @param env - The environment to read `CI` from. Default the process environment; a test passes its own.
 */
export function progressEnabled(env?: Record<string, string | undefined>): boolean {
	return allowed && Boolean(process.stdout.isTTY) && Boolean(process.stderr.isTTY) && !isCI(env);
}

/**
 * A spinner for one step at a time that a step can print through. Steps that only return a result use {@link
 * withProgress}; a step that prints its own result line while it runs prints through `print`. A `listen` hook, or else the
 * one set with {@link setProgressListener}, can change the spinner's text while the step runs, for instance to say that
 * a request is being sent again.
 */
export function createProgress(
	print: (line: string) => void,
	enabled: () => boolean = () => progressEnabled(),
	listen?: ProgressListener
): Progress {
	let active: Ora | undefined;
	return {
		async run(label, fn) {
			if (!enabled()) return fn(() => {});
			const resume = pauseCommandSpinner();
			const spinner = ora({ text: label, stream: process.stderr, discardStdin: false }).start();
			active = spinner;
			const update = (text: string) => {
				spinner.text = text;
			};
			const stopListening = (listen ?? defaultListener)?.(label, update);
			try {
				return await fn(update);
			} finally {
				stopListening?.();
				spinner.stop();
				active = undefined;
				resume();
			}
		},
		print(line) {
			const spinner = active;
			if (!spinner) return print(line);
			spinner.stop();
			print(line);
			spinner.start();
		},
	};
}

/** `fn` under a cleared-when-done spinner named `label`, on a terminal only. `fn` is given `update` to change the text. */
export function withProgress<T>(
	label: string,
	fn: (update: (text: string) => void) => Promise<T>,
	listen?: ProgressListener
): Promise<T> {
	return createProgress(() => {}, progressEnabled, listen).run(label, fn);
}
