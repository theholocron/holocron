import type { CommandThread, CommandThreadDeps, ThreadSession } from "./command-thread.type.js";

/** How long log lines wait to be posted together, in milliseconds: a chatty command makes one post per window. */
export const COMMAND_THREAD_BATCH_MS = 3000;

/** The most lines one thread takes; the rest are counted and named in one line at the end. */
export const COMMAND_THREAD_MAX_LINES = 150;

/**
 * The thread name for a command: `holocron sync specs — 2026-12-02 14:05 UTC`.
 *
 * @param command - The command path.
 * @param at - When it started, `Date.now()`.
 */
export function commandThreadName(command: string, at: number): string {
	return `holocron ${command} — ${new Date(at).toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

/**
 * Start a command's Discord thread (spec `tech-discord-notifications-v2`, step 7). Nothing waits for it: the setting is
 * read and the thread opened in the background while the command runs, lines that arrive earlier are kept, and they are
 * posted in batches of one per {@link COMMAND_THREAD_BATCH_MS}. A run the setting does not cover (`off`, or `agents` for
 * a person) opens nothing and its `finish()` is `false`. Every failure is swallowed; the caller bounds `finish()` with
 * its own deadline.
 *
 * @param command - The command path, `sync specs`.
 * @param deps - Who is running, the setting, how a thread is opened and the clock.
 */
export function startCommandThread(command: string, deps: CommandThreadDeps): CommandThread {
	const batchMs = deps.batchMs ?? COMMAND_THREAD_BATCH_MS;
	const buffer: string[] = [];
	let taken = 0;
	let dropped = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let sending: Promise<void> = Promise.resolve();

	const ready: Promise<ThreadSession | undefined> = (async () => {
		const mode = await deps.mode();
		if (mode === "off" || (mode === "agents" && deps.actor.actor !== "agent")) return undefined;
		return deps.open(commandThreadName(command, deps.now()));
	})().catch(() => undefined);

	const send = (): void => {
		sending = sending.then(async () => {
			const session = await ready;
			const lines = buffer.splice(0);
			if (session && lines.length > 0) await session.post(lines).catch(() => undefined);
		});
	};

	return {
		push(line) {
			if (taken >= COMMAND_THREAD_MAX_LINES) {
				dropped += 1;
				return;
			}
			taken += 1;
			buffer.push(line);
			if (timer === undefined) {
				timer = setTimeout(() => {
					timer = undefined;
					send();
				}, batchMs);
				timer.unref();
			}
		},
		async finish(finalLine) {
			clearTimeout(timer);
			timer = undefined;
			const session = await ready;
			if (!session) return false;
			await sending;
			if (dropped > 0) buffer.push(`… ${dropped} more lines not shown`);
			buffer.push(finalLine);
			try {
				await session.post(buffer.splice(0));
				return true;
			} catch {
				return false;
			}
		},
	};
}
