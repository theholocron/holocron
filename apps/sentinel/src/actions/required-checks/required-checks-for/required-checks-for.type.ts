import type { GitHubClient } from "@theholocron/github-client";

import type { ReadAggregatePosterInput, ReadAggregatePosterResult } from "../../ci-aggregate/index.js";
import type { ReadBaseRequirementsInput, ReadBaseRequirementsResult } from "../read-base-requirements/index.js";
import type { ReadRulesetRequiredInput, ReadRulesetRequiredResult } from "../read-ruleset-required/index.js";

/** What {@link requiredChecksFor} reads with. */
export interface RequiredChecksForInput {
	/** The installation client of the repository. */
	client: Pick<GitHubClient, "git" | "rulesets">;
	/** `owner/repo`. */
	repo: string;
	/** The pull request's base branch, where the list is read. */
	baseRef: string;
	/** The pull request's head commit, where `ci.aggregate` is read. */
	sha: string;
	/** A finished check's name: when given, a name that is not a required check ends the read before the head is read. */
	name?: string;
	/** Epoch milliseconds, for the caches. */
	now?: number;
	/** Replace the three reads, for tests. */
	readBase?: (input: ReadBaseRequirementsInput) => Promise<ReadBaseRequirementsResult>;
	readRuleset?: (input: ReadRulesetRequiredInput) => Promise<ReadRulesetRequiredResult>;
	readPoster?: (input: ReadAggregatePosterInput) => Promise<ReadAggregatePosterResult>;
}
