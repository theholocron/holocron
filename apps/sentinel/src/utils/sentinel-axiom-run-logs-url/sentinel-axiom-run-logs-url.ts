import { createEnvLookup, type EnvLookup, PREFIX, withEnvPrefix } from "@theholocron/env-utils/lookup";

import { axiomRunLogsUrl } from "../axiom-run-logs-url/index.js";
import { sentinelCiLogsDataset } from "../sentinel-ci-logs-dataset/index.js";

/**
 * The Axiom link to the logs of one Actions run, from Sentinel's settings: the org from `HOLOCRON_AXIOM_ORG` (else
 * `AXIOM_ORG`) and the dataset from `sentinelCiLogsDataset()` (the CLI's dataset, which holds the `github_run_id` lines: an
 * override, else `HOLOCRON_AXIOM_DATASET`, else `holocron`; never Sentinel's own), both through `createEnvLookup`.
 *
 * @param runId - The Actions run's id.
 * @param env - The environment to read; tests pass a fake.
 * @returns The link, or `undefined` when the organization is not set.
 */
export function sentinelAxiomRunLogsUrl(runId: string, env: EnvLookup = createEnvLookup()): string | undefined {
	return axiomRunLogsUrl({
		org: withEnvPrefix(env, PREFIX).get("AXIOM_ORG"),
		dataset: sentinelCiLogsDataset(env),
		runId,
	});
}
