import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../../plugin/index.js";
import type { ReleasedPackage } from "../released-packages/index.js";

/** What {@link runSyncReleases} needs. */
export interface RunSyncReleasesInput {
	/** The repo's config. */
	loaded: LoadedConfig;
	/** The runtime context; `dryRun` prints the post and writes nothing. */
	context: RuntimeContext;
	/** The commit the release started from (the workflow's `previous`); empty or absent counts every public package. */
	from?: string;
	/** The release commit. */
	to: string;
	/** The release's tag; names the release and links its GitHub release. Without it the two commits name it. */
	tag?: string;
	/** The channel to post in. Defaults to `releases`. */
	channel?: string;
	/** The `notifications` provider to post through, when several are configured. */
	provider?: string;
	/** Post without asking (a workflow needs it). */
	yes?: boolean;
	/** Builds the loader; tests pass one. */
	loader?: PluginLoader;
	/** Whether a terminal can be asked. Defaults to whether stdin is one. */
	interactive?: boolean;
	/** Asks the yes/no question. Defaults to an inquirer prompt. */
	confirm?: (message: string) => Promise<boolean>;
	/** Where the lines go. Defaults to the console. */
	print?: (line: string) => void;
}

/** What a run did. */
export interface SyncReleasesReport {
	/** `skip` when it is not configured, `cancelled` when the answer was no. */
	status: "ok" | "fail" | "skip" | "cancelled";
	/** The public packages the release published, once found. */
	packages?: ReleasedPackage[];
	/** What was written: the message made, the thread started, the package lines posted. */
	posted?: { message: boolean; thread: boolean; lines: number };
	/** Why it did not run, when that is so. */
	reason?: string;
}
