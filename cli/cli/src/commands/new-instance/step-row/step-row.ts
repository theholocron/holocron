import type { CheckRow } from "@theholocron/kyber/ui";

import type { SetupStepResult } from "../../setup/run-step/index.js";

/**
 * A setup step (`ensureInstanceProject()` reports in them) as a row of `new instance`: `ok` and `fail` stay, and a step a
 * dry run did not run, or the provider skipped, is a skipped row that says which.
 */
export function stepRow(step: SetupStepResult): CheckRow {
	const status = step.status === "ok" || step.status === "fail" ? step.status : "skip";
	const detail = step.message ?? (step.status === "dry-run" ? "would run" : "");
	return { id: `instance:${step.capability}:${step.step}`, title: step.step, status, detail, problems: [] };
}
