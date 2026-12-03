import type { GitHubClient } from "@theholocron/github-client";

import type { AggregatePullRequest } from "../../ci-aggregate/read-pull-request/index.js";
import type { RequiredChecksFor, RequiredChecksTrigger } from "../required-checks.type.js";
import type { RequiredChecksForInput } from "../required-checks-for/index.js";

/** The deployment binding the board and the feed already use; without it neither runs, so neither does this. */
export interface RequiredChecksEnv {
	SENTINEL_REPO?: string;
}

/** What {@link runRequiredChecks} reads with. */
export interface RunRequiredChecksInput {
	/** The installation client of the repository the delivery is about. */
	client: GitHubClient;
	env: RequiredChecksEnv;
	/** `owner/repo`. */
	repo: string;
	trigger: RequiredChecksTrigger;
	/** Epoch milliseconds; now when left out. For tests. */
	now?: number;
	/** The pull request cache, for tests; one per process by default. */
	pullRequestCache?: Map<string, { at: number; value: AggregatePullRequest }>;
	/** Replaces {@link requiredChecksFor}, for tests. */
	requiredFor?: (input: RequiredChecksForInput) => Promise<RequiredChecksFor>;
}
