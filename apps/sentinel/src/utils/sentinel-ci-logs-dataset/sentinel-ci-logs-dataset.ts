import { type EnvLookup, withEnvPrefix } from "@theholocron/env-utils/lookup";

/**
 * The Axiom dataset the CLI's log lines of a CI run are in: `SENTINEL_CI_LOGS_DATASET`. It is the CLI's own dataset (the
 * one the organization variable `AXIOM_DATASET` names for CI), not Sentinel's (`SENTINEL_AXIOM_DATASET`), and there is
 * no fallback to either and no built-in name.
 *
 * @param env - The environment to read; tests pass a fake.
 * @returns The dataset name, or `undefined` when it is not set.
 */
export function sentinelCiLogsDataset(env: EnvLookup): string | undefined {
	return withEnvPrefix(env, "SENTINEL").get("CI_LOGS_DATASET");
}
