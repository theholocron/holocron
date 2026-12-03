import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../../plugin/index.js";

/** What {@link runSyncPrs} needs. */
export interface RunSyncPrsInput {
	/** The repo's config. */
	loaded: LoadedConfig;
	/** The runtime context; `dryRun` reads GitHub and the forum and writes nothing. */
	context: RuntimeContext;
	/** Make the changes without asking (a scheduled run needs it). */
	yes?: boolean;
	/** Only these repositories (`owner/name`); empty or absent means this one and every one the forum has posts of. */
	repos?: string[];
	/** The `notifications` provider to use, when several are configured. */
	provider?: string;
	/** Builds the loader; tests pass one. */
	loader?: PluginLoader;
	/** The moment ages and `retainDays` count from; tests pass one. */
	now?: Date;
	/** Whether a terminal can be asked. Defaults to whether stdin is one. */
	interactive?: boolean;
	/** Asks the yes/no question. Defaults to an inquirer prompt. */
	confirm?: (message: string) => Promise<boolean>;
	/** Where the lines go. Defaults to the console. */
	print?: (line: string) => void;
}

/** How a run went, one count per way a post can end up. */
export interface SyncPrsCounts {
	/** Posts changed (tag, title, first message, archived or opened again). */
	updated: number;
	/** Posts deleted because their closed pull request is past `feeds.prs.retainDays`. */
	deleted: number;
	/** Posts that were already right. */
	unchanged: number;
	/** Posts and pull requests reported and left alone: a missing post, a gone pull request, a duplicate, a post kept for its replies. */
	reported: number;
	/** Posts that could not be read or written (a failing row each). */
	failed: number;
	/** Posts not reached because a service rate limited the run; the next run continues. */
	left: number;
	/** Repositories whose pull requests could not be read (404 or 403), left alone with one row each. */
	skipped: number;
}

/** What a run did. */
export interface SyncPrsReport {
	/** `skip` when it is not configured, `cancelled` when the answer was no. */
	status: "ok" | "fail" | "skip" | "cancelled";
	/** The counts of the run, once the posts were read. */
	counts?: SyncPrsCounts;
	/** Why it did not run, when that is so. */
	reason?: string;
}
