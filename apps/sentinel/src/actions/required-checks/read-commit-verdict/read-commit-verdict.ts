import { type RequiredChecksVerdict, requiredChecksVerdict } from "@theholocron/astromech";

import type { ReadCommitVerdictInput } from "./read-commit-verdict.type.js";

/**
 * Whether the required checks of one commit are green, from the API and never from a webhook payload: the commit's check
 * runs (one list, unless the caller passes the ones it has) and, only when the list names a commit status, its statuses
 * (a second list). The rule is astromech's `requiredChecksVerdict()`, the one `close work` and the board use: the newest
 * run of each name, a required check that has not posted or was cancelled is `pending`, and only required checks decide.
 */
export async function readCommitVerdict(input: ReadCommitVerdictInput): Promise<RequiredChecksVerdict> {
	const { client, repo, sha, required } = input;
	const runs = input.checkRuns ?? (await client.checks.listCheckRunsForRef(repo, sha));
	const statuses = required.statuses.length > 0 ? await client.statuses.listCommitStatuses(repo, sha) : [];
	return requiredChecksVerdict({
		expected: required.expected,
		statuses: required.statuses,
		checkRuns: runs.map((run) => ({
			id: run.id,
			name: run.name,
			status: run.status,
			conclusion: run.conclusion,
			startedAt: run.started_at ?? null,
			url: run.details_url ?? run.html_url,
			appSlug: run.app?.slug ?? null,
		})),
		commitStatuses: statuses.map((status) => ({
			context: status.context,
			state: status.state,
			url: status.target_url,
		})),
	});
}
