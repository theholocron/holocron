import { requiredChecks } from "@theholocron/astromech";

import { declaredRequiredChecks } from "../../commands/declared-required-checks/index.js";
import type { ConfigRequiredContextsInput } from "./config-required-contexts.type.js";

/** A config's required contexts: `repo.requiredChecks` when declared, else what `setup` writes to the ruleset. */
export function configRequiredContexts(config: ConfigRequiredContextsInput): string[] {
	const declared = declaredRequiredChecks(config.repo);
	if (declared !== undefined) return declared;
	const tasks: ConfigRequiredContextsInput = { tasks: config.tasks };
	if (config.extraRequiredChecks) tasks.extraRequiredChecks = config.extraRequiredChecks;
	if (config.ci) tasks.ci = config.ci;
	return requiredChecks(tasks, false);
}
