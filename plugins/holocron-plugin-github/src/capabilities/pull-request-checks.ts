import type { PullRequestChecks, PullRequestChecksState, SourceRequiredChecks } from "@theholocron/cli";
import { requiredChecksVerdict } from "@theholocron/cli";
import type { GitHubCheckRun, GitHubClient } from "@theholocron/github-client";

import { readCheckRuns, readCommitStatuses } from "./check-runs.js";

/** The check run the aggregate `ci` workflow posts on a pull request's head commit. */
const AGGREGATE_CHECK = "ci / Required checks";

const FAILED = new Set(["failure", "timed_out", "startup_failure", "action_required", "stale"]);

const newestFirst = (a: GitHubCheckRun, b: GitHubCheckRun) =>
	(b.started_at ?? "").localeCompare(a.started_at ?? "") || b.id - a.id;

/** The aggregate's verdict from its runs: only the newest counts; a cancelled or unfinished run is `pending`. */
function aggregateState(runs: readonly GitHubCheckRun[]): PullRequestChecksState {
	const newest = [...runs].sort(newestFirst)[0];
	if (!newest) return "none";
	if (newest.status !== "completed") return "pending";
	if (newest.conclusion === "success") return "success";
	if (newest.conclusion && FAILED.has(newest.conclusion)) return "failure";
	if (newest.conclusion === "cancelled") return "pending";
	return "none";
}

/**
 * The aggregate check of a commit and the checks that failed on it, read now (never cached, so a caller that polls sees
 * each change). The newest run of each name counts, so a job that failed and was re-run to green is not listed.
 */
async function aggregateChecksFor(client: GitHubClient, repo: string, sha: string): Promise<PullRequestChecks> {
	const runs = await client.checks.listCheckRunsForRef(repo, sha);
	const newest = new Map<string, GitHubCheckRun>();
	for (const run of [...runs].sort(newestFirst)) if (!newest.has(run.name)) newest.set(run.name, run);
	const state = aggregateState(runs.filter((r) => r.name === AGGREGATE_CHECK));
	const failing = [...newest.values()]
		.filter((r) => r.status === "completed" && r.conclusion !== null && FAILED.has(r.conclusion))
		.map((r) => ({ name: r.name, url: r.details_url ?? r.html_url }));
	return { state, sha, failing };
}

/**
 * Whether the required checks of a commit are green, for a repo with no `ci / Required checks` aggregate
 * (`ci.aggregate: "none"`). Reads the commit's check runs and, only when a status context is required, its commit
 * statuses, then lets the CLI's `requiredChecksVerdict()` decide: the rule lives there and nowhere else. Read now, never
 * cached. Optional checks that failed are listed with `required: false` and never change the state.
 */
async function requiredChecksFor(
	client: GitHubClient,
	repo: string,
	sha: string,
	required: SourceRequiredChecks
): Promise<PullRequestChecks> {
	const checkRuns = await readCheckRuns(client, repo, sha);
	const commitStatuses = required.statuses.length > 0 ? await readCommitStatuses(client, repo, sha) : [];
	const verdict = requiredChecksVerdict({
		expected: required.expected,
		statuses: required.statuses,
		checkRuns,
		commitStatuses,
	});
	const failing = verdict.failing.map((f) => ({
		name: f.name,
		...(f.url === undefined ? {} : { url: f.url }),
		required: f.required,
	}));
	return { state: verdict.state, sha, failing, ...(verdict.pending ? { pending: verdict.pending } : {}) };
}

/** The checks of a commit: the aggregate's verdict, or with `required` the required checks'. */
export function checksForSha(
	client: GitHubClient,
	repo: string,
	sha: string,
	required?: SourceRequiredChecks
): Promise<PullRequestChecks> {
	return required ? requiredChecksFor(client, repo, sha, required) : aggregateChecksFor(client, repo, sha);
}

/** The aggregate check of a pull request's newest commit and the checks that failed on it, read now. */
export async function readPullRequestChecks(
	client: GitHubClient,
	repo: string,
	number: number
): Promise<PullRequestChecks> {
	return aggregateChecksFor(client, repo, (await client.pulls.getPullRequest(repo, number)).head.sha);
}

/** Whether the required checks of a pull request's newest commit are green, for a repo with no aggregate. */
export async function readRequiredPullRequestChecks(
	client: GitHubClient,
	repo: string,
	number: number,
	required: SourceRequiredChecks
): Promise<PullRequestChecks> {
	return requiredChecksFor(client, repo, (await client.pulls.getPullRequest(repo, number)).head.sha, required);
}
