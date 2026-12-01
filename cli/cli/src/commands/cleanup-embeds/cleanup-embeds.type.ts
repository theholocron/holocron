import type { Logger } from "@theholocron/observability/core";

import type { LoadedConfig } from "../../config/index.js";
import type { HideLinkPreviewsResult, PluginLoader, RuntimeContext } from "../../plugin/index.js";
import type { NotificationsChannelAddPrint } from "../notifications-channel-add/index.js";

export interface RunCleanupEmbedsInput {
	loaded: LoadedConfig;
	context: RuntimeContext;
	/** The text channels to clean, by name (a leading `#` is fine). Defaults to `alerts`, `releases`, `deploys` and `sync`. */
	channels?: string[];
	/** How many of the newest messages to read in each channel. Defaults to 200; 1 to 1,000. */
	limit?: number;
	/** Which `notifications` provider, when several can hide link previews. */
	provider?: string;
	/** Edit without asking. */
	yes?: boolean;
	loader?: PluginLoader;
	/** Whether a terminal can be asked. Defaults to whether stdin is one. */
	interactive?: boolean;
	/** Asks the yes/no question. Defaults to an inquirer prompt. */
	confirm?: (message: string) => Promise<boolean>;
	print?: NotificationsChannelAddPrint;
	logger?: Logger;
}

export interface CleanupEmbedsReport {
	/** `fail` if a channel could not be read or cleaned, or the run could not start; `cancelled` when the person said no. */
	status: "ok" | "fail" | "dry-run" | "cancelled";
	/** What each channel's run came to, in the order the channels were given; a channel that failed to read has no result. */
	channels: Array<{ channel: string; result?: HideLinkPreviewsResult; message?: string }>;
	/** Messages edited over every channel (none on a dry run). */
	hidden: number;
	message?: string;
}
