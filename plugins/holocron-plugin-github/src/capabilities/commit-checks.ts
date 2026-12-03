import type { SourceCheckRun, SourceCommitStatus } from "@theholocron/cli";
import type { GitHubClient } from "@theholocron/github-client";

import { readCheckRuns, readCommitStatuses } from "./check-runs.js";

/** What the board reads on one pull request's head commit to decide its required checks. */
export interface CommitChecks {
	/** Every check run on the commit. */
	checkRuns: SourceCheckRun[];
	/** The commit's statuses; empty unless they were asked for. */
	commitStatuses: SourceCommitStatus[];
}

/** Reads one commit's checks; `withStatuses` is true only when a required context may be a commit status. */
export type CommitChecksReader = (repo: string, sha: string, withStatuses: boolean) => Promise<CommitChecks>;

/**
 * The real {@link CommitChecksReader}: one list of the commit's check runs and, only when asked, one of its statuses.
 * Read now, never cached.
 */
export function commitChecksReader(client: GitHubClient): CommitChecksReader {
	return async (repo, sha, withStatuses) => ({
		checkRuns: await readCheckRuns(client, repo, sha),
		commitStatuses: withStatuses ? await readCommitStatuses(client, repo, sha) : [],
	});
}
