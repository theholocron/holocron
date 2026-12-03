import type { RepoEnvironment } from "../../../config/index.js";
import type { Environment } from "../../../plugin/index.js";

/**
 * The Environments `setup` makes and `doctor environments` expects: the ones `repo.environments` declares, and no
 * others (#2674). Each carries only the settings that were written, so a setting left out is never changed. `setup` used to
 * make a fixed pair, `staging` and `production`, in every repository whether or not a job used them; it makes only what a
 * repository declares now, and never deletes one that exists.
 *
 * @param declared - `repo.environments`, if the config has it.
 */
export function declaredEnvironments(declared: readonly RepoEnvironment[] | undefined): Environment[] {
	return (declared ?? []).map((entry): Environment => ({
		name: entry.name,
		...(entry.reviewers !== undefined ? { reviewers: entry.reviewers.map(({ type, id }) => ({ type, id })) } : {}),
		...(entry.waitTimer !== undefined ? { waitTimer: entry.waitTimer } : {}),
		...(entry.preventSelfReview !== undefined ? { preventSelfReview: entry.preventSelfReview } : {}),
	}));
}
