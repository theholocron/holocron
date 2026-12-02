import type { GitHubCheckRun, GitHubClient } from "@theholocron/github-client";

import type { CiVerdict } from "../pr-feed.type.js";

/** What `readFailedJobs()` reads. */
export interface ReadFailedJobsInput {
	/** The installation's client. */
	client: GitHubClient;
	/** `owner/repo`. */
	repo: string;
	/** The check runs that did not succeed, already filtered. */
	runs: GitHubCheckRun[];
}

/** What `readFailedJobs()` gives back. */
export interface ReadFailedJobsResult {
	/** The failed checks, linked to their job and with the failed step when known. */
	failed: CiVerdict["failed"];
	/** The Actions run of the first failed job, when one of them is an Actions job. */
	runId?: string;
}
