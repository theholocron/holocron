import { ProviderApiError, type PullRequestState, type SourceRequiredChecks } from "@theholocron/cli";
import type { GitHubClient, GitHubPullRequestReview } from "@theholocron/github-client";

import { checksForSha } from "./pull-request-checks.js";

/** The reviews that count: each reviewer's last approval, change request or dismissal (a comment changes nothing). */
function reviewState(reviews: GitHubPullRequestReview[], requested: string[]): PullRequestState["review"] {
	const latest = new Map<string, string>();
	for (const r of reviews) {
		if (r.user && (r.state === "APPROVED" || r.state === "CHANGES_REQUESTED" || r.state === "DISMISSED")) {
			latest.set(r.user.login, r.state);
		}
	}
	const states = [...latest.values()];
	if (states.includes("CHANGES_REQUESTED")) return "changes_requested";
	if (states.includes("APPROVED")) return "approved";
	return requested.length > 0 ? "review_required" : "none";
}

const CI: Record<"success" | "failure" | "pending" | "none", PullRequestState["ci"]> = {
	success: "passing",
	failure: "failing",
	pending: "pending",
	none: "none",
};

/**
 * One pull request as the PR forum's post is rendered from it: the pull request, and for an open one its reviews and the
 * checks of its head commit (a finished pull request's tag needs neither, so they are not read). `undefined` for a pull
 * request that does not exist. Three reads for an open pull request, one for a closed one.
 */
export async function readPullRequestState(
	client: GitHubClient,
	repo: string,
	number: number,
	required?: SourceRequiredChecks
): Promise<PullRequestState | undefined> {
	let pull;
	try {
		pull = await client.pulls.getPullRequest(repo, number);
	} catch (err) {
		if (err instanceof ProviderApiError && err.status === 404) return undefined;
		throw err;
	}
	const closed = pull.state === "closed";
	const requestedReviewers = (pull.requested_reviewers ?? []).map((r) => r.login);
	const [reviews, checks] = closed
		? [[], undefined]
		: await Promise.all([
				client.pulls.listReviews(repo, number),
				checksForSha(client, repo, pull.head.sha, required),
			]);
	return {
		repo,
		number,
		title: pull.title,
		body: pull.body ?? "",
		url: pull.html_url,
		author: pull.user?.login ?? "unknown",
		authorIsBot: pull.user?.type === "Bot",
		draft: pull.draft ?? false,
		merged: pull.merged_at !== null,
		closed,
		createdAt: pull.created_at ?? new Date(0).toISOString(),
		...(pull.closed_at ? { closedAt: pull.closed_at } : {}),
		base: pull.base?.ref ?? "",
		requestedReviewers,
		review: reviewState(reviews, requestedReviewers),
		ci: checks ? CI[checks.state] : "none",
		mergeable:
			pull.mergeable_state === "dirty"
				? "conflicting"
				: pull.mergeable_state === undefined || pull.mergeable_state === "unknown"
					? "unknown"
					: "clean",
	};
}
