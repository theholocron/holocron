import type { GitTag } from "@theholocron/astromech";

import type { ReleasesIo } from "../doctor-releases/index.js";

/** Where one release line is, from the commits waiting to ship to the version npm serves. */
export type ReleaseLineState =
	/** No commit since the line's last tag counts toward a release. */
	| "nothing"
	/** Commits count and the release run has not reached the line's job. */
	| "not started"
	/** The line's job is queued, running or waiting for an approval, or its tag is too new for npm to serve yet. */
	| "pending"
	/** The run cut the line's tag and npm serves it. */
	| "released"
	/** The line's job failed, or its newest tag is one npm never received. */
	| "failed"
	/** The run saw the commits and finished, but cut no release for them. */
	| "skipped";

/** A line is done when nothing about it will change without someone acting: the states `--watch` stops on. */
export const FINISHED_STATES: readonly ReleaseLineState[] = ["released", "nothing", "failed", "skipped"];

/** One non-merge commit of a range: what the release rules read of it. */
export interface ReleaseCommit {
	/** The full hash. */
	hash: string;
	/** The subject line. */
	subject: string;
	/** The rest of the message. */
	body: string;
	/** The files it changed, repo-relative and `/`-separated. */
	files: string[];
}

/** One line a repository releases on, whether or not it publishes to npm. */
export interface ReleaseLineSpec {
	/** The group's folder, or `repo` for everything outside the groups. */
	id: string;
	/** What comes before the version in the line's tags: `v`, `configs-v`. */
	tagPrefix: string;
	/** The group's folder, or `undefined` for the line of everything outside the groups. */
	group?: string;
	/** The npm names the line publishes; empty for a group that only tags (`ci`). */
	packages: readonly string[];
}

/** What `check release` reads from git, npm, the workspace and the clock, so a test can supply all of them. */
export interface CheckReleaseIo extends ReleasesIo {
	/** The non-merge commits of a git range, newest first, with the files each changed. Throws when git cannot read it. */
	commits(range: string): ReleaseCommit[];
	/** The commit a branch is at, preferring `origin/<branch>`. Throws when the branch is unknown. */
	resolveBranch(branch: string): string;
	/** `git fetch --tags --force` from the remote, so the tags (a moved major tag too) and the branch are current. */
	fetchTags(): void;
	/** Waits that many milliseconds. */
	sleep(ms: number): Promise<void>;
}

/** The newest tag of a line on one channel. */
export interface LineTag extends GitTag {
	/** The version in the tag. */
	version: string;
}
