import type { GitHubClient } from "@theholocron/github-client";

import type { RequiredChecksFor } from "../required-checks.type.js";
import type { RequiredChecksForInput } from "../required-checks-for/index.js";

/** What {@link createRequiredCiReader} reads with. */
export interface CreateRequiredCiReaderInput {
	/** The installation client of the repository. */
	client: GitHubClient;
	/** `owner/repo`. */
	repo: string;
	/** Epoch milliseconds, for the caches. */
	now?: number;
	/** Replaces {@link requiredChecksFor}, for tests. */
	requiredFor?: (input: RequiredChecksForInput) => Promise<RequiredChecksFor>;
}
