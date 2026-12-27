/**
 * `@theholocron/holocron-plugin-apple` — entrypoint.
 *
 * Implements the `native` capability for Xcode apps by running Xcode's own command line tools on this Mac: `holocron
 * run build <app>` and `holocron run test:unit <app>`. It needs no token and makes no network call, so it loads with
 * nothing set; the App Store Connect keys are asked for only by the commands that talk to App Store Connect.
 */

import { existsSync } from "node:fs";
import { homedir, platform } from "node:os";
import { join } from "node:path";

import type { Native } from "@theholocron/cli";
import { createEnvLookup } from "@theholocron/env-utils/lookup";

import { type AppleContext, AppleNative } from "./capabilities/native.js";
import { systemRunner } from "./shell.js";

export type { AppleApp, ApplePlatform, AppleRequirement } from "./apple-app.js";
export { AppleConfigError, parseAppleApp, PLATFORMS } from "./apple-app.js";
export type { AppleContext } from "./capabilities/native.js";
export { AppleNative } from "./capabilities/native.js";
export { destinationFor, pickSimulator } from "./destination.js";
export type { CapturedResult, ProcessResult, Runner, RunOptions } from "./shell.js";
export { displayCommand, systemRunner } from "./shell.js";
export { derivedDataPath, xcodebuildArgs } from "./xcodebuild.js";

const env = createEnvLookup();

/** The user's cache folder: `XDG_CACHE_HOME`, else `~/Library/Caches` on a Mac and `~/.cache` elsewhere. */
function defaultCacheRoot(os: string): string {
	return env.get("XDG_CACHE_HOME") ?? join(homedir(), os === "darwin" ? "Library/Caches" : ".cache");
}

/** Options of the Apple plugin. They exist for tests; a repository passes none. */
export type ApplePluginOptions = Partial<AppleContext>;

/** Builds the `native` capability from the plugin options. */
export function native(options: ApplePluginOptions = {}): Native {
	const os = options.platform ?? platform();
	return new AppleNative({
		runner: options.runner ?? systemRunner,
		platform: os,
		exists: options.exists ?? existsSync,
		cacheRoot: options.cacheRoot ?? defaultCacheRoot(os),
	});
}

/** Creates the Apple plugin: its `native` capability. */
export function createPlugin(options: ApplePluginOptions = {}) {
	return {
		name: "@theholocron/holocron-plugin-apple",
		capabilities: {
			native: () => native(options),
		},
	};
}
