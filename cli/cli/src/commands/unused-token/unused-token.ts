import type { DoctorConfig } from "../../config/config/config.type.js";
import type { UnusedTokenDecision } from "./unused-token.type.js";

/** The reason a skipped token shows when the declaration gives none. */
export const DEFAULT_UNUSED_REASON = "not used by this repo";

/**
 * Reads `doctor.unusedTokens` for one token (`PluginToken.envName`). The one reader `doctor tokens`, `doctor secrets` and
 * `probe <provider> token` share, so the three agree. `undefined` means the token is judged as always: nothing is
 * skipped by default.
 *
 * @param doctor - The config's `doctor` block, or nothing.
 * @param envName - The token's `envName`.
 */
export function unusedToken(doctor: DoctorConfig | undefined, envName: string): UnusedTokenDecision | undefined {
	const entry = doctor?.unusedTokens?.[envName];
	if (entry === undefined) return undefined;
	if (entry === true) return { reason: DEFAULT_UNUSED_REASON, whole: true, permissions: [] };
	const permissions = entry.permissions ?? [];
	return {
		reason: entry.reason ?? DEFAULT_UNUSED_REASON,
		whole: permissions.length === 0,
		permissions,
	};
}

/**
 * The probe arguments that carry a token's skipped permission checks: `--unused-permissions a,b`, or nothing when the
 * token skips none (or is skipped whole, which no probe is run for).
 *
 * @param doctor - The config's `doctor` block, or nothing.
 * @param envName - The token's `envName`.
 */
export function unusedPermissionArgs(doctor: DoctorConfig | undefined, envName: string): string[] {
	const decision = unusedToken(doctor, envName);
	return decision && !decision.whole ? ["--unused-permissions", decision.permissions.join(",")] : [];
}
