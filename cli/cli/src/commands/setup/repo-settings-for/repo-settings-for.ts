import type { MergeMethod, RepoRuleset } from "../../../config/config/index.js";
import type { RepoSettings } from "../../../plugin/index.js";
import { BALANCED_REPO_SETTINGS } from "../repo-settings.js";

/** The merge methods `setup` allows when `repo.ruleset.mergeMethods` is not set: squash only (#3348). */
export const DEFAULT_MERGE_METHODS: readonly MergeMethod[] = ["squash"];

/**
 * The repository settings `setup` writes for a protection preset: the balanced ones, with the three merge switches
 * (`allow_squash_merge`, `allow_merge_commit`, `allow_rebase_merge`) set to match `repo.ruleset.mergeMethods`, so the
 * repository and the ruleset's `allowed_merge_methods` never disagree (#3348). `doctor repo` compares the same object.
 *
 * @param ruleset - `repo.ruleset`, if the config has it.
 */
export function repoSettingsFor(ruleset: RepoRuleset | undefined): RepoSettings {
	const methods = ruleset?.mergeMethods ?? DEFAULT_MERGE_METHODS;
	return {
		...BALANCED_REPO_SETTINGS,
		allow_squash_merge: methods.includes("squash"),
		allow_merge_commit: methods.includes("merge"),
		allow_rebase_merge: methods.includes("rebase"),
	};
}
