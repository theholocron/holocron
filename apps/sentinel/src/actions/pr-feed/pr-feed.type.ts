import type { SentinelCheckRun } from "../../utils/webhook/index.js";

/** What a delivery asks of the feed, normalized from the webhook event. */
export type PrFeedTrigger =
	/** A `pull_request` action. */
	| { kind: "pull_request"; action: string; numbers: number[] }
	/** A review was submitted or dismissed. */
	| { kind: "review"; numbers: number[] }
	/** A check run completed; the pull requests are the ones its commit is in. */
	| { kind: "check_run"; numbers: number[]; check: SentinelCheckRun };

export type { PullRequestState, PullRequestTag, RenderedPullRequest } from "@theholocron/cli";

/** The `ci / Required checks` verdict for one head commit. */
export interface CiVerdict {
	repo: string;
	sha: string;
	conclusion: "success" | "failure" | "timed_out" | "cancelled";
	runUrl: string;
	/** The aggregate's own summary, which lists every expected check. */
	summaryUrl?: string;
	/** The checks that did not succeed. */
	failed: { name: string; url: string }[];
}
