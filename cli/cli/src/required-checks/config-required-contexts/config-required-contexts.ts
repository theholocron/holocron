import { requiredChecks } from "@theholocron/astromech";

import { declaredRequiredChecks } from "../../commands/declared-required-checks/index.js";
import type { ConfigRequiredContextsInput } from "./config-required-contexts.type.js";

/**
 * The contexts of the repo's own list of required checks: the whole `repo.requiredChecks` when the repo declares it,
 * otherwise what `holocron setup` writes to the ruleset when there is no aggregate (`requiredChecks()`: the DCO check,
 * a context per required task, `extraRequiredChecks`). The one reading of a config's list, for the CLI and for Sentinel
 * at a ref.
 */
export function configRequiredContexts(config: ConfigRequiredContextsInput): string[] {
	const declared = declaredRequiredChecks(config.repo);
	if (declared !== undefined) return declared;
	const tasks: ConfigRequiredContextsInput = { tasks: config.tasks };
	if (config.extraRequiredChecks) tasks.extraRequiredChecks = config.extraRequiredChecks;
	if (config.ci) tasks.ci = config.ci;
	return requiredChecks(tasks, false);
}
