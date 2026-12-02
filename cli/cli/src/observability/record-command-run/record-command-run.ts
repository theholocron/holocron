import { isCommandLogSkipped } from "../command-log-skipped/index.js";
import { commandRunLine } from "../command-run-line/index.js";
import type { CommandRunDeps, CommandRunInput } from "./record-command-run.type.js";

/** How long recording may take before the CLI stops waiting for it (spec `tech-discord-notifications-v2`, step 6). */
export const COMMAND_LOG_POST_TIMEOUT_MS = 2000;

/** True while a record is being made, so a post that somehow runs a command cannot record itself again. */
let recording = false;

/**
 * Record one command run (spec `tech-discord-notifications-v2`, step 6). Every run is one `command_run` event through
 * the CLI's logger, which ships to Axiom when a dataset and token are set. An agent's run (or any run, with
 * `notifications.commandLog: "all"`) is also posted as one line to the `agent-log` channel, or, when the run has a command thread open (step 7), as that
 * thread's last post. The whole path (the
 * logger's flush, the config read, the plugin load and the post) waits at most {@link COMMAND_LOG_POST_TIMEOUT_MS}.
 *
 * It never throws and never touches the exit code or the command's output: a missing provider or webhook, a refusal, a
 * timeout and a thrown error all end quietly. Nothing is recorded in CI or under test, for the commands in
 * `COMMAND_LOG_SKIPPED`, or while another record is being made.
 *
 * @param input - The run: names and numbers, never a value.
 * @param deps - The logger, the setting and the post.
 */
export async function recordCommandRun(input: CommandRunInput, deps: CommandRunDeps): Promise<void> {
	if (recording || deps.disabled || isCommandLogSkipped(input.command)) return;
	recording = true;
	try {
		await within(record(input, deps), COMMAND_LOG_POST_TIMEOUT_MS);
	} catch {
		// Recording is best effort: it must not change a command's result.
	} finally {
		recording = false;
	}
}

/** The work of one record: log the event, start flushing the logger, read the setting and post when it says to. */
async function record(input: CommandRunInput, deps: CommandRunDeps): Promise<void> {
	deps.logger.info(
		{
			event: "command_run",
			command: input.command,
			flags: [...input.flags],
			repo: input.repo,
			exit_code: input.exitCode,
			duration_ms: input.durationMs,
			actor: input.actor.actor,
			agent: input.actor.agent,
		},
		"command run"
	);
	// The logger's transport sends in a worker thread: without this the process can exit before the line leaves.
	const flushed = deps.logger.flush().catch(() => undefined);
	const line = commandRunLine(input);
	// Step 7: when the run has a thread open, the line is its last post and is not posted a second time.
	const threaded = deps.thread ? await deps.thread.finish(line) : false;
	if (!threaded) {
		const mode = await deps.mode();
		if (mode !== "off" && (mode === "all" || input.actor.actor === "agent")) await deps.post(line);
	}
	await flushed;
}

/** Wait for `work` for at most `ms`; a rejection is thrown to the caller, a late finish is ignored. */
async function within(work: Promise<void>, ms: number): Promise<void> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout = new Promise<void>((resolve) => {
		timer = setTimeout(resolve, ms);
	});
	// A post that finishes (or fails) after the wait is over must not become an unhandled rejection.
	work.catch(() => undefined);
	try {
		await Promise.race([work, timeout]);
	} finally {
		clearTimeout(timer);
	}
}
