import type { CommandThreadsMode } from "../../config/index.js";
import type { CommandActor } from "../detect-actor/index.js";

/** An open thread that lines can be posted to. */
export interface ThreadSession {
	/** Post `lines` to the thread. It may throw or hang: the thread swallows and bounds it. */
	post(lines: string[]): Promise<void>;
}

/** The parts of the real world a command thread uses, so a test passes fakes. */
export interface CommandThreadDeps {
	/** Who is running. */
	actor: CommandActor;
	/** The `notifications.commandThreads` setting. */
	mode: () => Promise<CommandThreadsMode>;
	/** Opens the thread, named `name`, in the `agent-log` channel; `undefined` when no provider can thread. */
	open: (name: string) => Promise<ThreadSession | undefined>;
	/** `Date.now()`. */
	now: () => number;
	/** How long lines wait to be sent together, in milliseconds. Defaults to `COMMAND_THREAD_BATCH_MS` (three seconds). */
	batchMs?: number;
}

/** A command's thread: lines go in as it runs and one last post ends it. */
export interface CommandThread {
	/** Add one log line; it is sent with the next batch, once the thread is open. */
	push(line: string): void;
	/**
	 * Send what is left and `finalLine` (the status and exit code) as the thread's last post.
	 *
	 * @returns `true` when the thread took the final line; `false` when it is not open (off for this run, no provider that
	 * can thread, a failure), so the caller posts the line to the channel itself.
	 */
	finish(finalLine: string): Promise<boolean>;
}
