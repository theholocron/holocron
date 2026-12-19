import type { CheckStatus } from "@theholocron/kyber/ui";
import type { Logger } from "@theholocron/observability/core";

import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../../plugin/index.js";
import type { CheckReleaseIo, ReleaseLineState } from "../check-release.type.js";

export interface RunCheckReleaseInput {
	/** The loaded config: its `release` task names the version groups and `providers.ci` the run to read. */
	loaded: LoadedConfig;
	/** The runtime context. */
	context: RuntimeContext;
	/** The release branch to read, `main` by default (`alpha` reads the prerelease channel). */
	branch?: string;
	/** Read again until every line is `released`, `nothing`, `failed` or `skipped` (`--watch`). */
	watch?: boolean;
	/** With `watch`: how many minutes to wait before giving up. Default 60. */
	timeoutMinutes?: number;
	/** With `watch`: seconds between reads. Default 30. */
	intervalSeconds?: number;
	/** `git fetch --tags` before each read; `watch` always does. */
	fetch?: boolean;
	/** Print the report as JSON instead of the table. */
	json?: boolean;
	/** Under each line, list the commits that count. */
	commits?: boolean;
	/** Defaults to the real git, npm registry and workspace. */
	io?: CheckReleaseIo;
	/** Defaults to a loader over the config's `ci` provider. */
	loader?: PluginLoader;
	/** Where the lines go. Defaults to the console. */
	print?: (line: string) => void;
	/** Structured-logging sink. Defaults to the command-bound root. */
	logger?: Logger;
}

/** One release line in a report. */
export interface ReleaseLineReport {
	/** The group's folder, or `repo`. */
	id: string;
	/** Where the line is. */
	state: ReleaseLineState;
	/** The version of its newest tag on the channel. */
	current?: string;
	/** The version the commits waiting would release, when it is known. */
	next?: string;
	/** How many commits count toward a release. */
	count: number;
	/** The biggest bump among them. */
	bump?: "major" | "minor" | "patch";
	/** The commits that count, newest first. */
	commits: { hash: string; subject: string }[];
	/** One sentence on why the line is in that state. */
	detail: string;
}

/** The release run a report read. */
export interface ReleaseRunReport {
	/** The provider's id for the run. */
	id: string | number;
	/** Where it is, or how it ended. */
	status: string;
	/** Its page. */
	url: string;
	/** The commit it ran for. */
	sha: string;
}

export interface CheckReleaseReport {
	/** `fail` when a line failed, the wait timed out or nothing could be read; otherwise `ok`. */
	status: CheckStatus;
	/** The branch read. */
	branch: string;
	/** The channel it releases on: `latest` or `alpha`. */
	channel: string;
	/** The latest release run on the branch, when the provider has one. */
	run?: ReleaseRunReport;
	/** What could not be read and so left a line to git and npm alone. */
	notes: string[];
	/** One entry per release line, in release order. */
	lines: ReleaseLineReport[];
	/** Why the status is `fail` when no line failed. */
	reason?: string;
}
