import type { SourceRequiredChecks } from "@theholocron/cli";
import type { GitHubCheckRun, GitHubClient } from "@theholocron/github-client";

/** What {@link readCommitVerdict} reads. */
export interface ReadCommitVerdictInput {
	/** The installation client of the repository. */
	client: Pick<GitHubClient, "checks" | "statuses">;
	/** `owner/repo`. */
	repo: string;
	/** The commit to judge. */
	sha: string;
	/** The checks that must be green. */
	required: SourceRequiredChecks;
	/** The commit's check runs when the caller already read them, which saves the list. */
	checkRuns?: GitHubCheckRun[];
}
