import { createEnvLookup, isCI } from "@theholocron/env-utils/lookup";

/**
 * Whether the command log is off for this process: in CI (a run nobody watches posts through its own workflow) and
 * under test (`NODE_ENV=test`, which vitest sets), so neither writes an event or posts a line.
 *
 * @param source - The environment to read; the process environment when left out.
 */
export function commandLogDisabled(source?: Record<string, string | undefined>): boolean {
	const env = createEnvLookup(source);
	return isCI(source) || env.get("NODE_ENV") === "test";
}
