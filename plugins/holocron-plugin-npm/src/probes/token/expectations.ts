import type { TokenExpectation } from "@theholocron/cli";

/**
 * Where the stage-only npm token (`HOLOCRON_NPM_TOKEN`, #2777) is held: the `agent` layer only, so a person's `local`,
 * `dev`, `ci` and `prod` Environments hold none and a layer that does without being declared fails the check. It is a
 * short-lived token (a stage-only granular token with a short expiry), so it is due after 30 days and flagged 7 days
 * before an expiry. npm reports neither the token's age nor its permissions to the token, so no permissions are
 * declared and the probe says it cannot judge them. This is the plugin's `tokens` declaration, read through
 * `tokenExpectations()`; change it and the npm row in `docs/src/content/docs/tokens.mdx` together.
 */
export const EXPECTED: TokenExpectation = {
	layers: ["agent"],
	// Every other layer that reads an Environment: `doctor tokens` fails a copy held in any of them (#2825).
	forbiddenLayers: ["local", "dev", "ci", "prod", "preview"],
	rotation: { maxAgeDays: 30, warnDays: 7 },
};
