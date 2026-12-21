import type { Logger } from "@theholocron/observability/core";

import type { LoadedConfig } from "../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../plugin/index.js";
import type { ScreenshotDriver } from "../../screenshot/capture-screenshots/index.js";

/** Where the pictures are read from and written to; the disk by default. A test passes a fake. */
export interface ScreenshotFiles {
	/** The file's bytes, or `undefined` when there is none. */
	read(path: string): Promise<Uint8Array | undefined>;
	/** Write the file, making its folder. */
	write(path: string, data: Uint8Array): Promise<void>;
}

export interface RunScreenshotInput {
	loaded: LoadedConfig;
	context: RuntimeContext;
	loader: PluginLoader;
	print: (line: string) => void;
	logger: Logger;
	/** Only this app's pages. */
	app?: string;
	/** Open every app at this address instead of the config's. */
	baseUrl?: string;
	/** Capture nothing into files: fail when a committed picture no longer matches its page. */
	check?: boolean;
	/** Put the committed pictures into the open pull request's body instead of capturing. */
	body?: boolean;
	/** With `body`: add a "before" column from the base commit's files. */
	showBefore?: boolean;
	/** Open the browser; Playwright from the repository by default. */
	createDriver?: (repoRoot: string) => Promise<ScreenshotDriver>;
	/** The disk by default. */
	files?: ScreenshotFiles;
	/** Run `git` in the repository root and return its trimmed output; throws on failure. */
	git?: (args: readonly string[]) => string;
}

/** What happened to one page's file. */
export type ScreenshotOutcome = "written" | "unchanged" | "stale" | "failed";

export interface ScreenshotPageReport {
	/** The picture's file. */
	file: string;
	outcome: ScreenshotOutcome;
	/** Why it failed. */
	message?: string;
}

export interface ScreenshotReport {
	/** `dry-run` when nothing was written or posted because of `--dry-run`. */
	status: "ok" | "fail" | "dry-run";
	pages: ScreenshotPageReport[];
	message?: string;
}
