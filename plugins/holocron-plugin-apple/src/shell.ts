/**
 * Runs Xcode's own command line tools (`xcodebuild`, `xcrun`, `ditto`).
 *
 * Every call takes a program and an argument list and never goes through a shell, so a path with a space, a quote or a
 * `$` in it is one argument and nothing else. A build takes minutes, so {@link Runner.stream} hands output over line by
 * line as it arrives; the 1Password plugin's wrapper collects it, which only suits a short call such as listing
 * devices, and that is what {@link Runner.capture} is for.
 */

import { spawn } from "node:child_process";

import { createEnvLookup } from "@theholocron/env-utils/lookup";

/** What a finished process reports. */
export interface ProcessResult {
	/** The exit code, or `undefined` when the process was ended by a signal or could not start. */
	readonly code: number | undefined;
	/** Why it could not start (the program is not installed), when that is what happened. */
	readonly spawnError?: string;
	/** The process group was stopped at its deadline. */
	readonly timedOut?: true;
}

/** What a captured call returns: the result and everything the process wrote. */
export interface CapturedResult extends ProcessResult {
	/** What the process wrote to standard output. */
	readonly stdout: string;
	/** What the process wrote to standard error. */
	readonly stderr: string;
}

/** How a process is run. */
export interface RunOptions {
	/** The folder to run it in. */
	readonly cwd?: string;
	/** Explicit child environment, replacing inherited variables when present. */
	readonly env?: Readonly<Record<string, string>>;
	/** Maximum duration in milliseconds for a POSIX release hook and its process group. */
	readonly timeoutMs?: number;
	/** Called with each line the process writes, standard error included, as it arrives. */
	readonly onOutput?: (line: string) => void;
}

/** The two ways a command runs; tests inject a fake and no test needs Xcode. */
export interface Runner {
	/** Runs a long command and hands its output over as it arrives. */
	stream(program: string, args: readonly string[], options?: RunOptions): Promise<ProcessResult>;
	/** Runs a short command and collects what it wrote. */
	capture(program: string, args: readonly string[], options?: RunOptions): Promise<CapturedResult>;
}

/** The minimal noncredential environment inherited by trusted release scripts and generation. */
export function releaseScriptEnvironment(
	lookup: Pick<ReturnType<typeof createEnvLookup>, "get"> = createEnvLookup()
): Record<string, string> {
	const env: Record<string, string> = {};
	for (const name of ["PATH", "HOME", "TMPDIR", "LANG", "LC_ALL", "DEVELOPER_DIR", "SDKROOT", "CI"]) {
		const value = lookup.get(name);
		if (value !== undefined) env[name] = value;
	}
	return env;
}

/** Splits a stream of chunks into lines, keeping a partial last line until it is finished. */
export function lineSplitter(onLine: (line: string) => void): { push(chunk: string): void; end(): void } {
	let rest = "";
	return {
		push(chunk) {
			rest += chunk;
			const lines = rest.split(/\r?\n/);
			rest = lines.pop()!;
			for (const line of lines) onLine(line);
		},
		end() {
			if (rest !== "") onLine(rest);
			rest = "";
		},
	};
}

function run(program: string, args: readonly string[], options: RunOptions, collect: boolean): Promise<CapturedResult> {
	return new Promise((resolve) => {
		let stdout = "";
		let stderr = "";
		let settled = false;
		let timedOut = false;
		let timer: ReturnType<typeof setTimeout> | undefined;
		const finish = (result: ProcessResult) => {
			if (settled) return;
			settled = true;
			clearTimeout(timer);
			out?.end();
			err?.end();
			resolve({ ...result, stdout, stderr });
		};
		const out = options.onOutput ? lineSplitter(options.onOutput) : undefined;
		const err = options.onOutput ? lineSplitter(options.onOutput) : undefined;
		const child = spawn(program, [...args], {
			...(options.cwd ? { cwd: options.cwd } : {}),
			...(options.env !== undefined ? { env: options.env } : {}),
			stdio: ["ignore", "pipe", "pipe"],
			detached: options.timeoutMs !== undefined,
		});
		if (options.timeoutMs !== undefined) {
			timer = setTimeout(() => {
				timedOut = true;
				// Preview hooks run on macOS. Stop the whole POSIX group, including children holding output pipes.
				try {
					process.kill(-child.pid!, "SIGKILL");
				} catch {
					// If the group already exited, there may be no remaining process to stop.
					child.kill("SIGKILL");
				}
			}, options.timeoutMs);
		}
		child.stdout.setEncoding("utf8");
		child.stderr.setEncoding("utf8");
		child.stdout.on("data", (chunk: string) => {
			if (collect) stdout += chunk;
			out?.push(chunk);
		});
		child.stderr.on("data", (chunk: string) => {
			if (collect) stderr += chunk;
			err?.push(chunk);
		});
		child.on("error", (error) => finish({ code: undefined, spawnError: error.message }));
		child.on("close", (code) =>
			finish(timedOut ? { code: undefined, timedOut: true } : { code: code ?? undefined })
		);
	});
}

/** The real runner: `spawn` with an argument list, no shell, standard input closed. */
export const systemRunner: Runner = {
	stream: (program, args, options = {}) => run(program, args, options, false),
	capture: (program, args, options = {}) => run(program, args, options, true),
};

/**
 * One line a person can read for a command: each argument is quoted when it needs it. It is for printing only; nothing
 * ever runs this string.
 */
export function displayCommand(program: string, args: readonly string[]): string {
	return [program, ...args]
		.map((part) => (/^[\w@%+=:,./-]+$/.test(part) ? part : `'${part.replaceAll("'", "'\\''")}'`))
		.join(" ");
}
