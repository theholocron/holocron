import { errorMessage } from "@theholocron/misc-utils";

import type { RepoRuleset } from "../../../config/config/index.js";
import { ProviderApiError, type Source } from "../../../plugin/index.js";
import { branchRulesetName, buildRulesetPayload } from "../branch-protection.js";
import type { SetupStepResult } from "../run-step/index.js";

/**
 * The ruleset of each branch in `repo.protectedBranches` (#2894, spec `tech-protected-branches`): the one
 * `buildRulesetPayload()` aimed at `refs/heads/<branch>`, made or updated by its name, never deleted. One result per
 * branch, so a failure on one leaves the others written. A 403 means rulesets are unavailable on the plan: the
 * classic protection `upsertBranchProtection()` falls back to covers these branches too, so it is a skip here.
 */
export async function upsertProtectedBranches(
	source: Source,
	dryRun: boolean,
	branches: readonly string[],
	requiredChecks: string[],
	pins: Readonly<Record<string, number>> = {},
	settings: RepoRuleset = {}
): Promise<SetupStepResult[]> {
	const results: SetupStepResult[] = [];
	let existing: Awaited<ReturnType<Source["listRulesets"]>> | undefined;
	for (const branch of branches) {
		const name = branchRulesetName(branch);
		const step = `upsert ruleset ${name}`;
		if (dryRun) {
			results.push({ capability: "source", step, status: "dry-run" });
			continue;
		}
		try {
			existing ??= await source.listRulesets();
			const found = existing.find((r) => r.name === name);
			const payload = buildRulesetPayload(requiredChecks, pins, branch, settings);
			if (found) {
				await source.updateRuleset(found.id, payload);
				results.push({ capability: "source", step, status: "ok", message: "updated" });
			} else {
				await source.createRuleset(payload);
				results.push({ capability: "source", step, status: "ok", message: "created" });
			}
		} catch (err) {
			if (err instanceof ProviderApiError && err.status === 403) {
				results.push({
					capability: "source",
					step,
					status: "skip",
					message: "rulesets unavailable on this plan (see the default branch's step)",
				});
			} else {
				results.push({ capability: "source", step, status: "fail", message: errorMessage(err) });
			}
		}
	}
	return results;
}
