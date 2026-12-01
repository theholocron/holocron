import type { SourceRequiredChecks } from "@theholocron/cli";

/**
 * Whether a finished check run is one of the required checks: a context named in `statuses` (as a check run named like
 * it), or a run named `<id> / ...` for an `expected` id, the way the aggregate and `requiredChecksVerdict()` match.
 * Cheap and pure, so it can run before anything is fetched.
 */
export function isRequiredCheck(name: string, required: SourceRequiredChecks): boolean {
	return required.statuses.includes(name) || required.expected.some((id) => name.startsWith(`${id} / `));
}
