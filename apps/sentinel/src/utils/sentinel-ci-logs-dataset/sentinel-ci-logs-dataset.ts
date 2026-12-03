import { type EnvLookup, PREFIX, withEnvPrefix } from "@theholocron/env-utils/lookup";

/** The CLI's own Axiom dataset, the one `holocron setup` makes (`HOLOCRON_AXIOM_DATASET`'s default). */
export const DEFAULT_CI_LOGS_DATASET = "holocron";

/**
 * The Axiom dataset the CLI's log lines of a CI run are in: `SENTINEL_CI_LOGS_DATASET` when it is set (an override),
 * else `HOLOCRON_AXIOM_DATASET`, else the CLI's default dataset `holocron`. It is the CLI's own dataset, never Sentinel's
 * (`SENTINEL_AXIOM_DATASET`), and the bare `AXIOM_DATASET` is not read.
 *
 * @param env - The environment to read; tests pass a fake.
 * @returns The dataset name.
 */
export function sentinelCiLogsDataset(env: EnvLookup): string {
	return (
		withEnvPrefix(env, "SENTINEL").get("CI_LOGS_DATASET") ??
		env.get(`${PREFIX}_AXIOM_DATASET`) ??
		DEFAULT_CI_LOGS_DATASET
	);
}
