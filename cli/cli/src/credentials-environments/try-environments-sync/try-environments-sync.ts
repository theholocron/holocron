import type { EnvironmentCandidate } from "../environment-layers/index.js";
import type { TriedEnvironments } from "../try-environments/index.js";

/**
 * `tryEnvironments()` for an `attempt` that is synchronous, which a deferred credentials read must be (the token
 * resolvers that trigger it cannot wait). A 404 is a miss; any other error is thrown. A missing optional Environment
 * is silent; a missing required one is reported by name.
 */
export function tryEnvironmentsSync<T>(
	candidates: EnvironmentCandidate[],
	attempt: (name: string) => T
): TriedEnvironments<T> {
	const found: TriedEnvironments<T>["found"] = [];
	const missing: string[] = [];
	for (const candidate of candidates) {
		try {
			found.push({ name: candidate.name, result: attempt(candidate.name) });
		} catch (err) {
			if ((err as { status?: unknown } | null)?.status !== 404) throw err;
			if (!candidate.optional) missing.push(candidate.name);
		}
	}
	return { found, missing };
}
