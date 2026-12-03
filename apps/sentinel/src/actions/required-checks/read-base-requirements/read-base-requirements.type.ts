import type { CiAggregatePoster } from "@theholocron/astromech/config";
import type { SourceRequiredChecks } from "@theholocron/cli";
import type { GitHubClient } from "@theholocron/github-client";

import type { ValidateConfigResult } from "../../../utils/validate-config/index.js";

/** What the config at the base branch says: who posts the aggregate, and the config's own list of required checks. */
export type ReadBaseRequirementsResult =
	{ ok: true; poster: CiAggregatePoster; required: SourceRequiredChecks } | { ok: false; reason: string };

/** What {@link readBaseRequirements} reads with. */
export interface ReadBaseRequirementsInput {
	/** The installation client of the repository. */
	client: Pick<GitHubClient, "git">;
	/** `owner/repo`. */
	repo: string;
	/** The pull request's base branch: a pull request cannot shrink the gate that governs it. */
	baseRef: string;
	/** Epoch milliseconds, for the cache; `Date.now()` when left out. */
	now?: number;
	/** The cache; one per process by default. */
	cache?: Map<string, { at: number; value: ReadBaseRequirementsResult }>;
	/** Replaces `validateConfig`, for tests. */
	validateConfig?: (input: {
		client: Pick<GitHubClient, "git">;
		repo: string;
		ref: string;
	}) => Promise<ValidateConfigResult>;
}
