/** The state of a post in the #prs forum, shown as its tag. */
export type PullRequestTag =
	"draft" | "conflicts" | "failing" | "changes requested" | "ready" | "in review" | "merged" | "closed";

/** A pull request as a post in the PR forum is rendered from it, fetched by the caller and never taken from an event. */
export interface PullRequestState {
	/** `owner/repo`. */
	repo: string;
	/** The pull request's number. */
	number: number;
	/** The pull request's title. */
	title: string;
	/** The description as written; empty when there is none. */
	body: string;
	/** The address of the pull request's page. */
	url: string;
	/** The author's login. */
	author: string;
	/** Whether the author is a bot account. */
	authorIsBot: boolean;
	/** Whether it is a draft. */
	draft: boolean;
	/** Whether it was merged. */
	merged: boolean;
	/** Whether it is closed, merged or not. */
	closed: boolean;
	/** When it was opened, an ISO timestamp. */
	createdAt: string;
	/** When it was closed or merged, an ISO timestamp; absent while it is open or when the provider does not say. */
	closedAt?: string;
	/** The branch it merges into. */
	base: string;
	/** The people whose review is still asked for. */
	requestedReviewers: string[];
	/** Where the reviews stand. */
	review: "approved" | "changes_requested" | "review_required" | "none";
	/** The `ci / Required checks` result for the head commit. */
	ci: "passing" | "failing" | "pending" | "none";
	/** Whether it merges cleanly. */
	mergeable: "clean" | "conflicting" | "unknown";
}

/** What the renderer gives back: the post title, the first message (no footer) and the tag. */
export interface RenderedPullRequest {
	/** The post's title. */
	title: string;
	/** The first message, without the provider's footer. */
	body: string;
	/** The tag the post carries. */
	tag: PullRequestTag;
}
