import type { AggregateCheckRun, AggregateCommitStatus } from "../evaluate-aggregate/index.js";

/** Everything {@link requiredChecksVerdict} reads: one commit's runs and statuses and what must be green. */
export interface RequiredChecksInput {
	/** Check ids: each needs a check run named `<id> / ...`. An empty list makes the verdict `none`. */
	expected: string[];
	/** Contexts that must reach success, as a check run named like the context, else as a commit status. */
	statuses: string[];
	/** Every check run on the commit, any order and any number per name. */
	checkRuns: AggregateCheckRun[];
	/** The commit statuses, newest first as the API returns them. */
	commitStatuses: AggregateCommitStatus[];
	/** Set when the state could not be read in full (a truncated list, a failed read): the verdict is then `none`. */
	incomplete?: string;
	/** Count a commit status named `<id> / ...` as task `<id>`'s check, as {@link evaluateAggregate} does. Off when absent. */
	taskStatuses?: boolean;
}

/** Where the required checks of a commit stand: the same four words as `PullRequestChecks.state` in the CLI. */
export type RequiredChecksState = "success" | "failure" | "pending" | "none";

/** One failing check of a commit. */
export interface RequiredChecksFailure {
	/** The failing check run's name, or the id or context of a required check that failed. */
	name: string;
	/** A link to the check, absent when there is none. */
	url?: string;
	/** True when the check is required; an optional failure never changes the state. */
	required: boolean;
}

/** The verdict, shaped like the CLI's `PullRequestChecks` (without the `sha`), so a caller can pass it on as it is. */
export interface RequiredChecksVerdict {
	/** `success` only when every required check is green; `pending` while one can still change; `none` when unknown. */
	state: RequiredChecksState;
	/** The failing checks of the commit, the required ones first; empty unless something failed. */
	failing: RequiredChecksFailure[];
	/** Ids of the required checks not yet green and not failed (unposted, running, cancelled); absent when none. */
	pending?: string[];
}
