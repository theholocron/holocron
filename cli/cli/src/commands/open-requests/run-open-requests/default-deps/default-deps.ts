import { execFile, spawn } from "node:child_process";
import {
	closeSync,
	lstatSync,
	mkdirSync,
	openSync,
	readFileSync,
	readlinkSync,
	rmSync,
	symlinkSync,
	writeSync,
} from "node:fs";
import { promisify } from "node:util";

import { createPrivateFile, isGitIgnored } from "@theholocron/kyber/secrets";

import type { CommandOutcome, OpenRequestsDeps, PathState } from "../run-open-requests.type.js";

const run = promisify(execFile);

/** What is at `path`, without following a symlink. */
function inspect(path: string): PathState {
	let stat;
	try {
		stat = lstatSync(path);
	} catch (err) {
		if ((err as NodeJS.ErrnoException).code === "ENOENT") return { kind: "none" };
		throw err;
	}
	if (stat.isSymbolicLink()) return { kind: "symlink", to: readlinkSync(path) };
	if (!stat.isFile()) return { kind: "other" };
	return { kind: "file", firstLine: readFileSync(path, "utf8").split("\n")[0] };
}

/** Whether a process with this id is running. */
function alive(pid: number): boolean {
	try {
		process.kill(pid, 0);
		return true;
	} catch (err) {
		return (err as NodeJS.ErrnoException).code === "EPERM";
	}
}

/** Makes the lock file holding `pid`, or says it is held by a process that still runs; a lock of a dead one is replaced. */
function takeLock(path: string, pid: number): boolean {
	for (let attempt = 0; attempt < 2; attempt += 1) {
		try {
			const fd = openSync(path, "wx", 0o600);
			writeSync(fd, String(pid));
			closeSync(fd);
			return true;
		} catch (err) {
			if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
			const holder = Number.parseInt(readFileSync(path, "utf8"), 10);
			if (Number.isInteger(holder) && alive(holder)) return false;
			rmSync(path, { force: true });
		}
	}
	/* v8 ignore next -- only when another run takes the lock between the check and the retry */
	return false;
}

/** How long a command that makes a value may take (a sign-in prompt can wait for a person). */
const COMMAND_TIMEOUT_MS = 120_000;

/** Runs a command for its output; see {@link OpenRequestsDeps.runCommand}. */
function runCommand(
	run: string[],
	env: Record<string, string>,
	cwd: string,
	timeoutMs = COMMAND_TIMEOUT_MS
): Promise<CommandOutcome> {
	return new Promise((resolve) => {
		let settled = false;
		const finish = (outcome: CommandOutcome) => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			resolve(outcome);
		};
		// The program is never run through a shell, its input is closed and what it says on standard error is dropped.
		const child = spawn(run[0], run.slice(1), {
			cwd,
			env: { ...process.env, ...env },
			stdio: ["ignore", "pipe", "ignore"],
		});
		const timer = setTimeout(() => {
			child.kill("SIGKILL");
			finish({
				ok: false,
				reason: `took longer than ${timeoutMs >= 1000 ? Math.round(timeoutMs / 1000) : timeoutMs / 1000}s`,
			});
		}, timeoutMs);
		const chunks: Buffer[] = [];
		child.stdout.on("data", (chunk: Buffer) => chunks.push(chunk));
		child.once("error", (err) => {
			finish({
				ok: false,
				reason: (err as NodeJS.ErrnoException).code === "ENOENT" ? "was not found" : "could not be started",
			});
		});
		child.once("close", (code) => {
			finish(
				code === 0
					? { ok: true, stdout: Buffer.concat(chunks).toString("utf8") }
					: { ok: false, reason: `ended with ${code ?? "a signal"}` }
			);
		});
	});
}

/** The real collaborators of `open requests`. */
export function defaultDeps(): OpenRequestsDeps {
	return {
		isIgnored: isGitIgnored,
		makeDir: (dir) => void mkdirSync(dir, { recursive: true, mode: 0o700 }),
		createPrivateFile: (path, text) => closeSync(createPrivateFile(path, text).fd),
		inspect,
		symlink: (to, link) => symlinkSync(to, link),
		remove: (path) => rmSync(path, { force: true }),
		takeLock,
		runCommand,
		/* v8 ignore start -- the process list, the program and the signals are only real outside tests, which inject them */
		processes: async () => (await run("ps", ["-axo", "command"], { maxBuffer: 16 * 1024 * 1024 })).stdout,
		run: (launch) =>
			new Promise<number>((resolve, reject) => {
				const child = spawn(launch.command, launch.args, { stdio: "inherit" });
				const stop = () => child.kill("SIGTERM");
				process.once("SIGTERM", stop);
				child.once("error", (err) => {
					process.off("SIGTERM", stop);
					reject(err);
				});
				child.once("exit", (code) => {
					process.off("SIGTERM", stop);
					resolve(code ?? 0);
				});
			}),
		onTerminate: (handler) => {
			const events = ["SIGINT", "SIGTERM", "SIGHUP", "exit"] as const;
			for (const event of events) process.once(event, handler);
			return () => {
				for (const event of events) process.off(event, handler);
			};
		},
		pid: process.pid,
		platform: process.platform,
		/* v8 ignore stop */
	};
}
