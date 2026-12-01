import type { RepoConfig } from "../../config/index.js";

/** `repo.requiredChecks` de-duplicated, whole (nothing is added to it), or `undefined` when `setup` derives the list. */
export function declaredRequiredChecks(repo: Pick<RepoConfig, "requiredChecks"> | undefined): string[] | undefined {
	const declared = repo?.requiredChecks;
	return declared === undefined ? undefined : [...new Set(declared)];
}
