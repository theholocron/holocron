/**
 * `@theholocron/holocron-plugin-apple` — entrypoint.
 *
 * Implements the `native` capability for Xcode apps by running Xcode's own command line tools on this Mac: `holocron
 * run build <app>`, `holocron run test:unit <app>`, `holocron install <app>` and `holocron open <app>`. It needs no
 * token and makes no network call, so it loads with nothing set; the App Store Connect keys are asked for only by the
 * commands that talk to App Store Connect.
 */

import { existsSync, rmSync } from "node:fs";
import { chmod, mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { homedir, platform, tmpdir } from "node:os";
import { dirname, join } from "node:path";

import type { Native } from "@theholocron/cli";
import { createEnvLookup, holocronEnv } from "@theholocron/env-utils/lookup";

import { type AppleContext, AppleNative } from "./capabilities/native.js";
import type { AscContext, FileOps } from "./context.js";
import { resolveCredentials } from "./credentials.js";
import { devicesProbe } from "./probes/devices.js";
import { testflightPreflightProbe } from "./probes/testflight-preflight.js";
import { systemRunner } from "./shell.js";

export type { AppleApp, ApplePlatform, AppleReleaseSettings, AppleRequirement } from "./apple-app.js";
export { AppleConfigError, parseAppleApp, PLATFORMS } from "./apple-app.js";
export { nextBuildNumber } from "./build-number.js";
export type { AppleContext } from "./capabilities/native.js";
export { AppleNative } from "./capabilities/native.js";
export { checkApps } from "./check.js";
export { chooseDevice, type DeviceChoice } from "./choose-device.js";
export type { AscContext, AscCredentials, FileOps } from "./context.js";
export { KEY_NAMES, resolveCredentials } from "./credentials.js";
export { destinationFor, pickSimulator } from "./destination.js";
export { kindOf, listDevices, parseDevices } from "./devices.js";
export { installOnDevice, installOnMac, openInXcode } from "./install.js";
export { authArgs, withPrivateKey } from "./key-file.js";
export { devicesProbe, parseSimulators } from "./probes/devices.js";
export { ASC_PLATFORM, releaseApp } from "./release.js";
export type { CapturedResult, ProcessResult, Runner, RunOptions } from "./shell.js";
export { displayCommand, systemRunner } from "./shell.js";
export { buildSettingsArgs, builtProductPath, derivedDataPath, signedBuildArgs, xcodebuildArgs } from "./xcodebuild.js";

const env = createEnvLookup();

/** The user's cache folder: `XDG_CACHE_HOME`, else `~/Library/Caches` on a Mac and `~/.cache` elsewhere. */
function defaultCacheRoot(os: string): string {
	return env.get("XDG_CACHE_HOME") ?? join(homedir(), os === "darwin" ? "Library/Caches" : ".cache");
}

/** The real file operations. A temporary folder is made by `mkdtemp`, which leaves it readable by its owner only. */
const systemFiles: FileOps = {
	tryCreateLock: async (path) => {
		await mkdir(dirname(path), { recursive: true, mode: 0o700 });
		try {
			await mkdir(path, { mode: 0o700 });
			return true;
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code === "EEXIST") return false;
			throw error;
		}
	},
	makeTempDir: (prefix) => mkdtemp(join(tmpdir(), prefix)),
	read: (path) => readFile(path, "utf8"),
	remove: (path) => rm(path, { recursive: true, force: true }),
	rename: (from, to) => rename(from, to),
	writePrivate: async (path, text) => {
		await writeFile(path, text, { mode: 0o600 });
		await chmod(path, 0o600);
	},
	removeNow: (path) => rmSync(path, { recursive: true, force: true }),
};

/** The signals that end a process a person is running; a key file is removed before the process goes. */
const STOP_SIGNALS = ["SIGINT", "SIGTERM", "SIGHUP"] as const;

/**
 * Runs `handler` when the process is told to stop, then lets it stop as it would have. The listener is removed when the
 * returned function is called, so a finished release leaves none behind.
 */
function onStop(handler: () => void): () => void {
	const listeners = STOP_SIGNALS.map((signal) => {
		const listener = () => {
			handler();
			process.removeListener(signal, listener);
			process.kill(process.pid, signal);
		};
		process.on(signal, listener);
		return [signal, listener] as const;
	});
	return () => {
		for (const [signal, listener] of listeners) process.removeListener(signal, listener);
	};
}

/** The App Store Connect parts: the key from the environment or the vault, the client made on first use. */
function defaultAsc(): AscContext {
	return {
		credentials: () => resolveCredentials(),
		client: async (credentials, signal) => {
			// Loaded when asked for, so `run`, `install` and `open` work where the client package is not installed.
			const { createAppStoreConnectClient } = await import("@theholocron/app-store-connect-client");
			return createAppStoreConnectClient({ ...credentials, ...(signal ? { signal } : {}) });
		},
		sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
		now: () => Date.now(),
		onStop,
		processingTimeoutMs: 30 * 60_000,
		pollIntervalMs: 30_000,
	};
}

/** Options of the Apple plugin. They exist for tests; a repository passes none. */
export type ApplePluginOptions = Partial<AppleContext>;

/** The machine the capability runs on: what the options give, else this computer. */
export function createContext(options: ApplePluginOptions = {}): AppleContext {
	const os = options.platform ?? platform();
	return {
		runner: options.runner ?? systemRunner,
		platform: os,
		exists: options.exists ?? existsSync,
		cacheRoot: options.cacheRoot ?? defaultCacheRoot(os),
		files: options.files ?? systemFiles,
		installDir: options.installDir ?? "/Applications",
		env: options.env ?? ((name) => holocronEnv().get(name)),
		asc: options.asc ?? defaultAsc(),
	};
}

/** Builds the `native` capability from the plugin options. */
export function native(options: ApplePluginOptions = {}): Native {
	return new AppleNative(createContext(options));
}

/** Creates the Apple plugin: its `native` capability and its read-only probes. */
export function createPlugin(options: ApplePluginOptions = {}) {
	const context = createContext(options);
	return {
		name: "@theholocron/holocron-plugin-apple",
		probes: {
			devices: devicesProbe(context),
			"testflight-preflight": testflightPreflightProbe(context),
		},
		capabilities: {
			native: () => new AppleNative(context),
		},
	};
}
