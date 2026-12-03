import type { SourceRequiredChecks } from "@theholocron/cli";
import type { GitHubClient } from "@theholocron/github-client";

/** The live ruleset's required checks, or why they could not be read. */
export type ReadRulesetRequiredResult = { ok: true; required: SourceRequiredChecks } | { ok: false; why: string };

/** What {@link readRulesetRequired} reads with. */
export interface ReadRulesetRequiredInput {
	/** The installation client of the repository. */
	client: Pick<GitHubClient, "rulesets">;
	/** `owner/repo`. */
	repo: string;
	/** Epoch milliseconds, for the cache; `Date.now()` when left out. */
	now?: number;
	/** The cache; one per process by default. */
	cache?: Map<string, { at: number; value: ReadRulesetRequiredResult }>;
}
