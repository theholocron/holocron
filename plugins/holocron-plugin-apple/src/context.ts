import type { NativeResult } from "@theholocron/cli";

import type { ProcessResult, Runner } from "./shell.js";

/** The few file operations the capability needs; tests replace them, so nothing in a test touches a real folder. */
export interface FileOps {
	/** Makes a new folder only its owner can read, under the system's temp folder, and returns its path. */
	makeTempDir(prefix: string): Promise<string>;
	/** Reads a text file. */
	read(path: string): Promise<string>;
	/** Removes a file or a folder and everything in it; nothing is an error when it is already gone. */
	remove(path: string): Promise<void>;
	/** Renames a file or a folder in place. */
	rename(from: string, to: string): Promise<void>;
}

/** What the capability needs from the machine; tests replace each part. */
export interface AppleContext {
	/** Runs the tools. */
	readonly runner: Runner;
	/** The operating system, as Node's `process.platform` names it. Only `darwin` has Xcode. */
	readonly platform: string;
	/** Whether a path exists. */
	readonly exists: (path: string) => boolean;
	/** The user's cache folder, where builds put their products. */
	readonly cacheRoot: string;
	/** File operations. */
	readonly files: FileOps;
	/** Where a Mac app is installed (`/Applications`). */
	readonly installDir: string;
	/** A Holocron variable of the environment, by its name without the prefix (`APPLE_DEVICE`). */
	readonly env: (name: string) => string | undefined;
}

/** A finished command as the capability reports it. */
export const result = (
	status: NativeResult["status"],
	message: string,
	commands: readonly string[] = []
): NativeResult => ({
	status,
	message,
	commands,
});

/** Why a process that did not exit with 0 did not finish, in a sentence. */
export function failure(tool: string, run: ProcessResult): string {
	if (run.spawnError !== undefined) {
		return `${tool} could not start (${run.spawnError}); install Xcode and its command line tools`;
	}
	return run.code === undefined ? `${tool} was stopped` : `${tool} exited with code ${run.code}`;
}
