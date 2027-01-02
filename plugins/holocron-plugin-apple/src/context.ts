import type { AppStoreConnectClient } from "@theholocron/app-store-connect-client";
import type { NativeResult } from "@theholocron/cli";

import type { ProcessResult, Runner } from "./shell.js";

/** The few file operations the capability needs; tests replace them, so nothing in a test touches a real folder. */
export interface FileOps {
	/** Atomically creates a private lock directory; returns false if it already exists. */
	tryCreateLock(path: string): Promise<boolean>;
	/** Makes a new folder only its owner can read, under the system's temp folder, and returns its path. */
	makeTempDir(prefix: string): Promise<string>;
	/** Reads a text file. */
	read(path: string): Promise<string>;
	/** Removes a file or a folder and everything in it; nothing is an error when it is already gone. */
	remove(path: string): Promise<void>;
	/** Renames a file or a folder in place. */
	rename(from: string, to: string): Promise<void>;
	/** Writes a text file that only its owner can read (mode 0600). */
	writePrivate(path: string, text: string): Promise<void>;
	/** Removes a file or a folder at once, without waiting, for a process that is being stopped. */
	removeNow(path: string): void;
}

/** The team key for App Store Connect: the three values it is made of. Never printed. */
export interface AscCredentials {
	/** The key's id, the ten characters shown next to it in App Store Connect. */
	readonly keyId: string;
	/** The team's issuer id, a UUID. */
	readonly issuerId: string;
	/** The `.p8` file's text. */
	readonly privateKey: string;
}

/** What a release and the App Store Connect checks need beyond Xcode; tests replace each part. */
export interface AscContext {
	/** The team key, or the names of the variables that are not set. Left to the caller, so a command that needs none never asks. */
	readonly credentials: () => { ok: true; credentials: AscCredentials } | { ok: false; missing: readonly string[] };
	/** The API client for a key. Made when asked for, so the plugin loads without the client package. */
	readonly client: (credentials: AscCredentials, signal?: AbortSignal) => Promise<AppStoreConnectClient>;
	/** Waits. */
	readonly sleep: (ms: number) => Promise<void>;
	/** The clock, in milliseconds. */
	readonly now: () => number;
	/** Runs `handler` when the process is told to stop (Ctrl-C and the like), until the returned function is called. */
	readonly onStop: (handler: () => void) => () => void;
	/** How long to wait for Apple to process an upload, in milliseconds. */
	readonly processingTimeoutMs: number;
	/** How long between two looks at the upload, in milliseconds. */
	readonly pollIntervalMs: number;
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
	/** App Store Connect. */
	readonly asc: AscContext;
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
	if (run.timedOut) return `${tool} exceeded its deadline`;
	if (run.spawnError !== undefined) {
		return `${tool} could not start (${run.spawnError}); install Xcode and its command line tools`;
	}
	return run.code === undefined ? `${tool} was stopped` : `${tool} exited with code ${run.code}`;
}
