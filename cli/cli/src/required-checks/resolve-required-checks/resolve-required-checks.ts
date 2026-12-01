import { requiredChecks } from "@theholocron/astromech";
import type { TasksConfig } from "@theholocron/astromech/config";
import { describeError } from "@theholocron/kyber/ui";

import { declaredRequiredChecks } from "../../commands/declared-required-checks/index.js";
import { RULESET_NAME } from "../../commands/setup/branch-protection.js";
import type { ResolvedHolocronConfig } from "../../config/index.js";
import { requiredFromContexts } from "../required-from-contexts/index.js";
import type { ResolvedRequiredChecks, ResolveRequiredChecksInput } from "./resolve-required-checks.type.js";

/** The contexts of the repo's own list: what `holocron setup` writes to the ruleset when there is no aggregate. */
function configContexts(config: ResolvedHolocronConfig): string[] {
	const declared = declaredRequiredChecks(config.repo);
	if (declared !== undefined) return declared;
	const tasks: TasksConfig = { tasks: config.tasks };
	if (config.extraRequiredChecks) tasks.extraRequiredChecks = config.extraRequiredChecks;
	if (config.ci) tasks.ci = config.ci;
	return requiredChecks(tasks, false);
}

/**
 * The checks that must be green before a pull request may merge, for a repo whose `ci.aggregate` is `none` (spec
 * `tech-checks-without-aggregate`, decision 2): the live ruleset's required contexts first, read through the `source`
 * provider, because the ruleset is the real gate. When that cannot be read (the provider has no ruleset reads, the
 * call throws, the repo has no active `holocron-default-branch` ruleset, or it requires no checks) the checkout's own
 * list is used, the one `setup` writes to the ruleset, and `why` says why. Both go through
 * {@link requiredFromContexts}, so the result has one shape either way.
 *
 * The ruleset is found by name, as `doctor repo` does; the provider reports no branch conditions, so there is no
 * branch argument. Never throws: a failed read is a fallback, not an error.
 */
export async function resolveRequiredChecks(input: ResolveRequiredChecksInput): Promise<ResolvedRequiredChecks> {
	const { source, config } = input;
	const fallback = (why: string): ResolvedRequiredChecks => ({
		required: requiredFromContexts(configContexts(config)),
		from: "config",
		why,
	});
	if (!source.listRulesets || !source.getRulesetDetail) {
		return fallback("the source provider cannot read rulesets");
	}
	try {
		const found = (await source.listRulesets()).find((r) => r.name === RULESET_NAME && r.enforcement === "active");
		if (!found) return fallback(`no active ruleset ${RULESET_NAME}`);
		const detail = await source.getRulesetDetail(found.id);
		if (detail.requiredChecks.length === 0) return fallback(`ruleset ${RULESET_NAME} requires no checks`);
		return { required: requiredFromContexts(detail.requiredChecks), from: "ruleset" };
	} catch (err) {
		return fallback(`could not read the ruleset: ${describeError(err)}`);
	}
}
