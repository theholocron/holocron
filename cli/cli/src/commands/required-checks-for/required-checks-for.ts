import { createAstromech, type StatusContext } from "@theholocron/astromech";
import type { TasksConfig } from "@theholocron/astromech/config";

import type { ResolvedHolocronConfig } from "../../config/index.js";
import { getLogger } from "../../observability/logger/index.js";
import { declaredRequiredChecks } from "../declared-required-checks/index.js";
import { hostsReusables } from "../repo-files/hosted-reusables.js";

/**
 * The status checks a `strict` ruleset requires for the repo at `repoRoot`, as `holocron setup` writes them and
 * `holocron doctor repo` compares them. A list the repo writes down (`repo.requiredChecks`) is the whole list.
 * Otherwise it comes from the task manifest. Only the repo that serves the reusables has the `ci` aggregate (polling for
 * every check costs GitHub quota, so no other repo gets one): there the list is `ci / Required checks` and `DCO`, unless
 * `ci.aggregate` is `none`. Every other repo lists `DCO`, each `{ required: true }` task's check and
 * `extraRequiredChecks` one by one.
 *
 * @param statusContexts - The coverage statuses a `coverage` provider reports, when the repo declares one.
 */
export function requiredChecksFor(
	config: ResolvedHolocronConfig,
	repoRoot: string,
	statusContexts?: readonly StatusContext[]
): string[] {
	const declared = declaredRequiredChecks(config.repo);
	if (declared !== undefined) return declared;
	const tasksConfig: TasksConfig = { tasks: config.tasks };
	if (config.extraRequiredChecks) tasksConfig.extraRequiredChecks = config.extraRequiredChecks;
	if (config.ci) tasksConfig.ci = config.ci;
	return createAstromech({
		cwd: repoRoot,
		config: tasksConfig,
		logger: getLogger(),
		...(statusContexts ? { statusContexts } : {}),
	}).requiredChecks(hostsReusables(repoRoot));
}
