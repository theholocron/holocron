import { detectEnvironment, holocronEnv } from "@theholocron/env-utils/lookup";
import { ConfigError } from "@theholocron/kyber/config";

import { derivesEnvironment } from "../derives-environment/index.js";
import { type EnvironmentCandidate, environmentLayers } from "../environment-layers/index.js";
import { repoSlug } from "../repo-slug/index.js";
import type { ResolveEnvironmentsInput } from "./resolve-environments.type.js";

/**
 * The Environments one `credentials` entry reads. An explicit name (the entry's `environment` option, else the shared
 * `credentials.environment`) is the only candidate and wins. Otherwise a deriving provider gets the names of its layer
 * (`environmentLayers()`) from the repo's `origin` (or the repository `HOLOCRON_CREDENTIALS_REPO` names) and `detectEnvironment()`. Nothing is read from a provider here. An empty list means there is nothing to read (the `test` layer).
 */
export async function resolveEnvironments(
	provider: string,
	explicit: string | undefined,
	input: ResolveEnvironmentsInput
): Promise<EnvironmentCandidate[]> {
	if (explicit !== undefined) return [{ name: explicit, optional: false }];
	if (!derivesEnvironment(provider)) return [];
	// `new repo` starts `sync` and `setup` in a repository that has no Environments yet and names the one it was run from
	// (`HOLOCRON_CREDENTIALS_REPO`, #3071), so the child reads the tokens the parent does. A malformed value is refused
	// in every layer, the `test` one included.
	const named = holocronEnv(input.env).get("CREDENTIALS_REPO");
	if (named !== undefined && !/^[^/\s]+\/[^/\s]+$/.test(named)) {
		throw new ConfigError(`HOLOCRON_CREDENTIALS_REPO must be <owner>/<repo>, not "${named}"`);
	}
	const layer = detectEnvironment(input.env);
	if (layer === "test") return [];
	return environmentLayers(named ?? (await repoSlug(input.repoRoot, input.gitExec)), layer);
}
