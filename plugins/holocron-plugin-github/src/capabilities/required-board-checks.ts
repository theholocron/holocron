import type { BoardPullRequestChecks, SourceRequiredChecks } from "@theholocron/cli";
import { requiredChecksVerdict } from "@theholocron/cli";

import type { CommitChecksReader } from "./commit-checks.js";

/**
 * The state of a pull request's required checks on its head commit, for a repo with no `ci / Required checks`
 * aggregate. The rule is the CLI's `requiredChecksVerdict()`, the one `close work` uses: a required check that has not
 * posted or whose newest run is unfinished or cancelled is `pending`, a failed one is `failure`, and an empty list is
 * `none` (unknown, never green) with no read at all.
 */
export async function requiredBoardChecks(
	read: CommitChecksReader,
	repo: string,
	sha: string,
	required: SourceRequiredChecks
): Promise<BoardPullRequestChecks> {
	if (required.expected.length === 0) return "none";
	const { checkRuns, commitStatuses } = await read(repo, sha, required.statuses.length > 0);
	return requiredChecksVerdict({
		expected: required.expected,
		statuses: required.statuses,
		checkRuns,
		commitStatuses,
	}).state;
}
