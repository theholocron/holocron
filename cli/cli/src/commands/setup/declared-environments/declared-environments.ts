import type { RepoEnvironment } from "../../../config/index.js";
import type { Environment } from "../../../plugin/index.js";
import { SETUP_ENVIRONMENTS } from "../setup-environments.js";

/**
 * The Environments `setup` makes and `doctor environments` expects: the fixed pair (`staging`, `production`, no
 * protection) and every one `repo.environments` declares (#2674). A declared one replaces the fixed one of the same
 * name (names ignore case), and carries only the settings that were written, so a setting left out is never changed.
 *
 * @param declared - `repo.environments`, if the config has it.
 */
export function declaredEnvironments(declared: readonly RepoEnvironment[] | undefined): Environment[] {
	const own = declared ?? [];
	const taken = new Set(own.map((entry) => entry.name.toLowerCase()));
	return [
		...SETUP_ENVIRONMENTS.filter((name) => !taken.has(name)).map((name): Environment => ({ name })),
		...own.map((entry): Environment => ({
			name: entry.name,
			...(entry.reviewers !== undefined
				? { reviewers: entry.reviewers.map(({ type, id }) => ({ type, id })) }
				: {}),
			...(entry.waitTimer !== undefined ? { waitTimer: entry.waitTimer } : {}),
			...(entry.preventSelfReview !== undefined ? { preventSelfReview: entry.preventSelfReview } : {}),
		})),
	];
}
