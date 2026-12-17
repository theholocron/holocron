import type { RepoRuleset } from "../../config/config/index.js";
import type { SourceRulesetDetail } from "../../plugin/index.js";
import { DEFAULT_MERGE_METHODS } from "../setup/repo-settings-for/index.js";

type Actor = { actorId?: number; actorType: string };

const actorKey = (a: Actor): string => `${a.actorType}:${a.actorId ?? "-"}`;
const actorList = (actors: readonly Actor[]): string =>
	actors.length === 0 ? "none" : actors.map(actorKey).sort().join(", ");

/**
 * Compares `repo.ruleset` (#3293), with each setting's default where the config leaves it out, against the live
 * ruleset: one line per setting that differs, naming the declared and the live value. A setting the provider did not
 * report is not compared. A live `dismissal_restriction` the config does not declare is a difference too, since the
 * next `setup` would drop it. Empty when they match.
 */
export function compareRulesetSettings(settings: RepoRuleset | undefined, detail: SourceRulesetDetail): string[] {
	const problems: string[] = [];
	const differs = (name: string, declared: unknown, live: unknown): void => {
		problems.push(`ruleset ${name} is ${JSON.stringify(live)}, declared ${JSON.stringify(declared)}`);
	};
	const pr = detail.pullRequest;
	if (pr?.requireExtraApprovalForUnattributedChanges !== undefined) {
		const declared = settings?.requireExtraApprovalForUnattributedChanges ?? false;
		if (pr.requireExtraApprovalForUnattributedChanges !== declared) {
			differs(
				"requireExtraApprovalForUnattributedChanges",
				declared,
				pr.requireExtraApprovalForUnattributedChanges
			);
		}
	}
	if (pr?.dismissStaleReviewsOnPush !== undefined) {
		const declared = settings?.dismissStaleReviewsOnPush ?? false;
		if (pr.dismissStaleReviewsOnPush !== declared) {
			differs("dismissStaleReviewsOnPush", declared, pr.dismissStaleReviewsOnPush);
		}
	}
	if (pr?.allowedMergeMethods !== undefined) {
		const declared = [...(settings?.mergeMethods ?? DEFAULT_MERGE_METHODS)].sort().join(", ");
		const live = [...pr.allowedMergeMethods].sort().join(", ");
		if (declared !== live) {
			problems.push(`ruleset allowed merge methods are ${live || "none"}, declared ${declared}`);
		}
	}
	if (detail.pullRequest !== undefined) {
		const declared = settings?.dismissalRestriction;
		const live = pr?.dismissalRestriction;
		if (declared === undefined && live !== undefined) {
			problems.push(
				`ruleset dismissalRestriction is enabled=${live.enabled}, actors ${actorList(live.allowedActors)}, which \`repo.ruleset\` does not declare`
			);
		} else if (declared !== undefined) {
			const summary = (r: { enabled: boolean; allowedActors: readonly Actor[] } | undefined): string =>
				r === undefined ? "none" : `enabled=${r.enabled}, actors ${actorList(r.allowedActors)}`;
			if (summary(declared) !== summary(live)) {
				problems.push(`ruleset dismissalRestriction is ${summary(live)}, declared ${summary(declared)}`);
			}
		}
	}
	if (detail.strictRequiredStatusChecks !== undefined) {
		const declared = settings?.strictRequiredStatusChecks ?? false;
		if (detail.strictRequiredStatusChecks !== declared) {
			differs("strictRequiredStatusChecks", declared, detail.strictRequiredStatusChecks);
		}
	}
	if (detail.bypassActors !== undefined) {
		const declared = settings?.bypassActors ?? [{ actorId: 4, actorType: "RepositoryRole", bypassMode: "always" }];
		const key = (a: Actor & { bypassMode: string }): string => `${actorKey(a)}/${a.bypassMode}`;
		const want = declared.map(key).sort().join(", ") || "none";
		const have = detail.bypassActors.map(key).sort().join(", ") || "none";
		if (want !== have) problems.push(`ruleset bypass actors are ${have}, declared ${want}`);
	}
	return problems;
}
