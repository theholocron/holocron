import type { RepoEnvironment } from "../../../config/index.js";
import type { Environment } from "../../../plugin/index.js";

const spell = (reviewer: { type: string; id: number }): string => `${reviewer.type}:${reviewer.id}`;

/**
 * Where the Environments that exist differ from the ones `repo.environments` declares (#2674): a reviewer missing or
 * extra, a different wait timer, a different self-review rule. Only a setting the declaration writes is compared, so one
 * left out is never a problem, and an Environment that is missing altogether is the existence check's to report.
 *
 * @param declared - `repo.environments`.
 * @param have - What the provider lists.
 * @returns One line per difference, naming the Environment; empty when everything declared holds.
 */
export function environmentProblems(declared: readonly RepoEnvironment[], have: readonly Environment[]): string[] {
	const byName = new Map(have.map((env) => [env.name.toLowerCase(), env]));
	const problems: string[] = [];
	for (const want of declared) {
		const actual = byName.get(want.name.toLowerCase());
		if (!actual) continue;
		if (want.reviewers !== undefined) {
			const wanted = new Set(want.reviewers.map(spell));
			const found = new Set((actual.reviewers ?? []).map(spell));
			const missing = [...wanted].filter((key) => !found.has(key));
			const extra = [...found].filter((key) => !wanted.has(key));
			if (missing.length > 0) {
				problems.push(`${want.name}: required reviewers lack ${missing.join(", ")}`);
			}
			if (extra.length > 0) {
				problems.push(
					`${want.name}: required reviewers have ${extra.join(", ")}, which the config does not declare`
				);
			}
		}
		if (want.waitTimer !== undefined && (actual.waitTimer ?? 0) !== want.waitTimer) {
			problems.push(
				`${want.name}: wait timer is ${actual.waitTimer ?? 0} minutes, the config says ${want.waitTimer}`
			);
		}
		if (want.preventSelfReview !== undefined && (actual.preventSelfReview ?? false) !== want.preventSelfReview) {
			problems.push(
				`${want.name}: prevent self-review is ${actual.preventSelfReview ?? false}, the config says ${want.preventSelfReview}`
			);
		}
	}
	return problems;
}
