import type { GitHubCheckRun, GitHubClient } from "@theholocron/github-client";

import type { PullRequestState } from "../pr-feed.type.js";

export interface ReadPullRequestStateInput {
	client: GitHubClient;
	/** `owner/repo`. */
	repo: string;
	number: number;
	/** What to say the pull request's age is counted from when GitHub gives no creation time. */
	now: Date;
	/** Reads "CI" for a pull request with no aggregate run on its head commit; the feed's own reading is used without it. */
	requiredCi?: RequiredCiReader;
}

/**
 * What the feed's "CI" is for a pull request that has no `ci / Required checks` run (holocron#2757): `undefined` leaves the
 * feed's own reading alone. It gets the head commit's check runs the feed already read, so it asks GitHub for no list of them.
 */
export type RequiredCiReader = (input: {
	/** The pull request's base branch, where the list of required checks is read. */
	baseRef: string;
	/** The head commit. */
	sha: string;
	checkRuns: GitHubCheckRun[];
}) => Promise<PullRequestState["ci"] | undefined>;

/** What the feed knows about a pull request now. */
export interface PullRequestSnapshot {
	state: PullRequestState;
	/** The head commit. */
	headSha: string;
	/** Who merged it, when it is merged. */
	mergedBy?: string;
	diff: { additions: number; deletions: number; changedFiles: number };
	/** Every check run on the head commit. */
	checkRuns: GitHubCheckRun[];
}
