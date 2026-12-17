import { errorMessage } from "@theholocron/misc-utils";

import type { RepoRuleset } from "../../config/config/index.js";
import { ProviderApiError, type Source } from "../../plugin/index.js";
import { DEFAULT_MERGE_METHODS } from "./repo-settings-for/index.js";
import type { SetupStepResult } from "./run-step/index.js";

/** The name of the ruleset `holocron setup` makes for the default branch. */
export const RULESET_NAME = "holocron-default-branch";

/** The name of the ruleset `setup` makes for one more protected branch (`repo.protectedBranches`, #2894). */
export const branchRulesetName = (branch: string): string => `holocron-branch-${branch}`;

export function buildClassicProtectionPayload(requiredChecks: string[] = []): Record<string, unknown> {
	return {
		required_status_checks: requiredChecks.length > 0 ? { strict: false, contexts: requiredChecks } : null,
		enforce_admins: false,
		required_pull_request_reviews: {
			required_approving_review_count: 0,
			dismiss_stale_reviews: false,
			require_code_owner_reviews: false,
		},
		restrictions: null,
		allow_force_pushes: false,
		allow_deletions: false,
	};
}

/**
 * The ruleset `setup` writes. `pins` maps a required context to the integration id of the one GitHub App whose check
 * may satisfy it (written as `integration_id` on that entry); a context with no entry may be satisfied by any app.
 * With `branch` it is the ruleset of that one branch (`repo.protectedBranches`): the same rules, required checks and
 * bypass, under `branchRulesetName()`, aimed at `refs/heads/<branch>` instead of the default branch.
 * `settings` is `repo.ruleset` (#3293): each setting it leaves out keeps the value written before it existed, so with
 * none the payload is unchanged.
 */
export function buildRulesetPayload(
	requiredChecks: string[] = [],
	pins: Readonly<Record<string, number>> = {},
	branch?: string,
	settings: RepoRuleset = {}
): Record<string, unknown> {
	const rules: Record<string, unknown>[] = [
		{ type: "deletion" },
		{ type: "non_fast_forward" },
		{
			type: "pull_request",
			parameters: {
				required_approving_review_count: 0,
				// Holocron squash-merges: the pull request title becomes the commit subject semantic-release reads (#3348).
				allowed_merge_methods: [...(settings.mergeMethods ?? DEFAULT_MERGE_METHODS)],
				dismiss_stale_reviews_on_push: settings.dismissStaleReviewsOnPush ?? false,
				require_code_owner_review: false,
				require_last_push_approval: false,
				required_review_thread_resolution: true,
				// GitHub defaults this to `true`. It bumps the required approval
				// count to 1 for a PR with unverified / unattributed commits —
				// which, with `required_approving_review_count: 0` and a single
				// maintainer, is an unsatisfiable block (the author can't
				// self-approve). Admin bypass already covers the real risk.
				require_extra_approval_for_unattributed_changes:
					settings.requireExtraApprovalForUnattributedChanges ?? false,
				...(settings.dismissalRestriction === undefined
					? {}
					: {
							dismissal_restriction: {
								enabled: settings.dismissalRestriction.enabled,
								allowed_actors: settings.dismissalRestriction.allowedActors.map((a) => ({
									actor_id: a.actorId,
									actor_type: a.actorType,
								})),
							},
						}),
			},
		},
	];
	if (requiredChecks.length > 0) {
		rules.push({
			type: "required_status_checks",
			parameters: {
				required_status_checks: requiredChecks.map((context) =>
					pins[context] === undefined ? { context } : { context, integration_id: pins[context] }
				),
				strict_required_status_checks_policy: settings.strictRequiredStatusChecks ?? false,
			},
		});
	}
	return {
		name: branch === undefined ? RULESET_NAME : branchRulesetName(branch),
		target: "branch",
		enforcement: "active",
		// Repository admins (role 4) can bypass — required for semantic-release
		// and other automation that pushes directly to the default branch.
		bypass_actors: settings.bypassActors?.map((a) => ({
			...(a.actorId === undefined ? {} : { actor_id: a.actorId }),
			actor_type: a.actorType,
			bypass_mode: a.bypassMode,
		})) ?? [{ actor_id: 4, actor_type: "RepositoryRole", bypass_mode: "always" }],
		conditions: {
			ref_name: { include: [branch === undefined ? "~DEFAULT_BRANCH" : `refs/heads/${branch}`], exclude: [] },
		},
		rules,
	};
}

// Tries the modern Rulesets API first, falls back to classic branch protection
// if rulesets return 403 (requires GitHub Team+ on private repos), and gracefully
// skips if both APIs are unavailable (GitHub Free on private repos).
export async function upsertBranchProtection(
	source: Source,
	dryRun: boolean,
	requiredChecks: string[],
	pins: Readonly<Record<string, number>> = {},
	protectedBranches: readonly string[] = [],
	settings: RepoRuleset = {}
): Promise<SetupStepResult> {
	const step = `upsert ruleset ${RULESET_NAME}`;
	if (dryRun) return { capability: "source", step, status: "dry-run" };

	// Attempt 1: modern rulesets
	try {
		const existing = await source.listRulesets();
		const found = existing.find((r) => r.name === RULESET_NAME);
		if (found) {
			await source.updateRuleset(found.id, buildRulesetPayload(requiredChecks, pins, undefined, settings));
			return { capability: "source", step, status: "ok", message: "updated" };
		}
		await source.createRuleset(buildRulesetPayload(requiredChecks, pins, undefined, settings));
		return { capability: "source", step, status: "ok", message: "created" };
	} catch (err) {
		if (!(err instanceof ProviderApiError) || err.status !== 403) {
			return {
				capability: "source",
				step,
				status: "fail",
				message: errorMessage(err),
			};
		}
	}

	// Attempt 2: classic branch protection (free-plan fallback)
	try {
		const repo = await source.getRepo();
		const branches = [repo.defaultBranch, ...protectedBranches];
		for (const branch of branches)
			await source.protectBranch(branch, buildClassicProtectionPayload(requiredChecks));
		return { capability: "source", step, status: "ok", message: `classic protection on ${branches.join(", ")}` };
	} catch (err) {
		if (err instanceof ProviderApiError && err.status === 403) {
			return {
				capability: "source",
				step,
				status: "skip",
				message: "branch protection unavailable on private repos without GitHub Pro/Team",
			};
		}
		return {
			capability: "source",
			step,
			status: "fail",
			message: errorMessage(err),
		};
	}
}
