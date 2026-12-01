import type { SourceRequiredChecks } from "@theholocron/cli";

/** Whether a check run's name is a required check, matched as `requiredChecksVerdict()` does. */
export function isRequiredCheck(name: string, required: SourceRequiredChecks): boolean {
	return required.statuses.includes(name) || required.expected.some((id) => name.startsWith(`${id} / `));
}
