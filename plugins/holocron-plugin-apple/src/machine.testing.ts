import { readFileSync } from "node:fs";

import { vi } from "vitest";

import { type AscOptions, fakeAsc } from "./asc.testing.js";
import type { AppleContext, FileOps } from "./context.js";
import type { CapturedResult, ProcessResult, Runner } from "./shell.js";

/** What `xcrun simctl list devices available --json` writes, with invented names and IDs. */
export const SIMCTL = readFileSync(new URL("./fixtures/simctl-devices.json", import.meta.url), "utf8");

/** What `xcrun devicectl list devices --json-output` writes, with invented names and IDs. */
export const DEVICECTL = readFileSync(new URL("./fixtures/devicectl-devices.json", import.meta.url), "utf8");

/** What `xcodebuild -showBuildSettings -json` prints for the example app. */
export const BUILD_SETTINGS = JSON.stringify([
	{
		action: "build",
		target: "Example",
		buildSettings: {
			FULL_PRODUCT_NAME: "Example.app",
			MARKETING_VERSION: "1.2.0",
			PRODUCT_BUNDLE_IDENTIFIER: "com.example.app",
			TARGET_BUILD_DIR: "/cache/dd/Build/Products/Debug-iphoneos",
		},
	},
]);

const ARCHIVE_PLIST_FIELDS: Readonly<Record<string, string>> = {
	"ApplicationProperties.ApplicationPath": "Applications/Example.app",
	CFBundleIdentifier: "com.example.app",
	CFBundleVersion: "42",
	CFBundleShortVersionString: "1.2.0",
};

function capturedDefaults(program: string, args: readonly string[]): Partial<CapturedResult> {
	if (program === "xcodebuild" && args.includes("-showBuildSettings")) return { stdout: BUILD_SETTINGS };
	if (program === "plutil") return { stdout: ARCHIVE_PLIST_FIELDS[args[1]!] ?? "" };
	if (program === "codesign" && args.includes("--display"))
		return { stderr: "Identifier=com.example.app\nTeamIdentifier=ABC1234567\n" };
	if (args.includes("simctl")) return { stdout: SIMCTL };
	return {};
}

/** One call the capability made to the fake machine. */
export interface Call {
	program: string;
	args: readonly string[];
	cwd?: string;
}

/** How a test shapes the fake machine. */
export interface MachineOptions {
	platform?: string;
	/** The results of the streamed commands, in order; a command with none left exits 0. */
	streams?: ProcessResult[];
	/** Answers a captured command; `undefined` falls back to the defaults below. */
	capture?: (program: string, args: readonly string[]) => Partial<CapturedResult> | undefined;
	/** Which paths exist. Left out, all do. */
	exists?: (path: string) => boolean;
	/** What the devicectl JSON file holds. */
	devices?: string;
	/** Lines a streamed command writes. */
	output?: string[];
	/** Makes a rename fail. */
	renameFails?: (from: string, to: string) => boolean;
	env?: Record<string, string>;
	/** App Store Connect: what the fake team has. */
	asc?: AscOptions;
}

/**
 * A machine for the capability's tests: a runner that records every command and answers it, a file system that records
 * what was renamed and removed, and the environment. No test needs Xcode, a device or an account.
 */
export function fakeMachine(over: MachineOptions = {}) {
	const calls = { stream: [] as Call[], capture: [] as Call[] };
	const files: string[] = [];
	const events: string[] = [];
	const written: { path: string; text: string }[] = [];
	const stops: string[] = [];
	const asc = fakeAsc(over.asc ?? {});
	const streams = [...(over.streams ?? [])];
	const runner: Runner = {
		stream: vi.fn(async (program, args, options) => {
			events.push(`stream ${program} ${args[0] ?? ""}`);
			calls.stream.push({ program, args, ...(options?.cwd ? { cwd: options.cwd } : {}) });
			for (const line of over.output ?? [`${program} says hello`]) options?.onOutput?.(line);
			return streams.shift() ?? { code: 0 };
		}),
		capture: vi.fn(async (program, args) => {
			calls.capture.push({ program, args });
			const answered = over.capture?.(program, args);
			const defaults = capturedDefaults(program, args);
			return { code: 0, stdout: "", stderr: "", ...defaults, ...answered };
		}),
	};
	const locks = new Set<string>();
	const fileOps: FileOps = {
		tryCreateLock: vi.fn(async (path: string) => {
			if (locks.has(path)) return false;
			locks.add(path);
			return true;
		}),
		makeTempDir: vi.fn(async (prefix: string) => {
			files.push(`mkdtemp ${prefix}`);
			return "/tmp/holocron-apple-test";
		}),
		read: vi.fn(async () => over.devices ?? DEVICECTL),
		remove: vi.fn(async (path: string) => {
			files.push(`remove ${path}`);
			events.push(`remove ${path}`);
			locks.delete(path);
		}),
		writePrivate: vi.fn(async (path: string, text: string) => {
			written.push({ path, text });
			events.push(`write ${path}`);
		}),
		removeNow: vi.fn((path: string) => {
			stops.push(path);
		}),
		rename: vi.fn(async (from: string, to: string) => {
			if (over.renameFails?.(from, to)) throw new Error("operation not permitted");
			files.push(`rename ${from} ${to}`);
		}),
	};
	const ctx: AppleContext = {
		runner,
		platform: over.platform ?? "darwin",
		exists: over.exists ?? (() => true),
		cacheRoot: "/cache",
		files: fileOps,
		installDir: "/Applications",
		env: (name) => over.env?.[name],
		asc: asc.ctx,
	};
	return { ctx, calls, files, events, runner, written, stops, asc };
}
