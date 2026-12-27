/**
 * `@theholocron/holocron-plugin-apple` — entrypoint.
 *
 * Implements the `native` capability for Xcode apps by running Xcode's own command line tools on this Mac: `holocron
 * run build <app>`, `holocron run test:unit <app>`, `holocron install <app>` and `holocron open <app>`. It needs no
 * token and makes no network call, so it loads with nothing set; the App Store Connect keys are asked for only by the
 * commands that talk to App Store Connect.
 */

import { existsSync } from "node:fs";
import { mkdtemp, readFile, rename, rm } from "node:fs/promises";
import { homedir, platform, tmpdir } from "node:os";
import { join } from "node:path";

import type { Native } from "@theholocron/cli";
import { createEnvLookup, holocronEnv } from "@theholocron/env-utils/lookup";

import { type AppleContext, AppleNative } from "./capabilities/native.js";
import type { FileOps } from "./context.js";
import { devicesProbe } from "./probes/devices.js";
import { systemRunner } from "./shell.js";

export type { AppleApp, ApplePlatform, AppleRequirement } from "./apple-app.js";
export { AppleConfigError, parseAppleApp, PLATFORMS } from "./apple-app.js";
export type { AppleContext } from "./capabilities/native.js";
export { AppleNative } from "./capabilities/native.js";
export { checkApps } from "./check.js";
export { chooseDevice, type DeviceChoice } from "./choose-device.js";
export type { FileOps } from "./context.js";
export { destinationFor, pickSimulator } from "./destination.js";
export { kindOf, listDevices, parseDevices } from "./devices.js";
export { installOnDevice, installOnMac, openInXcode } from "./install.js";
export { devicesProbe, parseSimulators } from "./probes/devices.js";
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
	makeTempDir: (prefix) => mkdtemp(join(tmpdir(), prefix)),
	read: (path) => readFile(path, "utf8"),
	remove: (path) => rm(path, { recursive: true, force: true }),
	rename: (from, to) => rename(from, to),
};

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
	};
}

/** Builds the `native` capability from the plugin options. */
export function native(options: ApplePluginOptions = {}): Native {
	return new AppleNative(createContext(options));
}

/** Creates the Apple plugin: its `native` capability and its `devices` probe. */
export function createPlugin(options: ApplePluginOptions = {}) {
	const context = createContext(options);
	return {
		name: "@theholocron/holocron-plugin-apple",
		probes: {
			devices: devicesProbe(context),
		},
		capabilities: {
			native: () => new AppleNative(context),
		},
	};
}
