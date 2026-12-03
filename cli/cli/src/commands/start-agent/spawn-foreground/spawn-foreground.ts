import { spawn } from "node:child_process";
import { constants } from "node:os";

/** The signals a person sends the terminal's foreground program: the agent gets them too, so Ctrl-C stops it. */
const FORWARDED = ["SIGINT", "SIGTERM", "SIGHUP"] as const;

/**
 * Runs a program in the foreground with exactly the environment it is given (not this process's), shares the terminal,
 * passes `SIGINT`, `SIGTERM` and `SIGHUP` on to it, and resolves with how it ended: its exit code, or 128 plus the
 * signal's number when a signal ended it, the way a shell reports it.
 *
 * @param command - The program.
 * @param args - Its arguments.
 * @param env - Its whole environment.
 * @returns The exit code.
 * @throws {Error} When the program cannot be started (not found, not executable).
 */
export function spawnForeground(
	command: string,
	args: readonly string[],
	env: Record<string, string>
): Promise<number> {
	return new Promise((resolve, reject) => {
		const child = spawn(command, [...args], { stdio: "inherit", env });
		const handlers = FORWARDED.map((signal) => [signal, () => child.kill(signal)] as const);
		for (const [signal, handler] of handlers) process.on(signal, handler);
		const stopForwarding = () => {
			for (const [signal, handler] of handlers) process.off(signal, handler);
		};
		child.on("error", (err) => {
			stopForwarding();
			reject(err);
		});
		child.on("close", (code, signal) => {
			stopForwarding();
			resolve(code !== null ? code : 128 + constants.signals[signal as NodeJS.Signals]);
		});
	});
}
