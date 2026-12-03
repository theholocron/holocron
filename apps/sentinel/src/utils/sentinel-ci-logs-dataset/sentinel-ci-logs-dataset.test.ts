import { createEnvLookup } from "@theholocron/env-utils/lookup";
import { describe, expect, it } from "vitest";

import { DEFAULT_CI_LOGS_DATASET, sentinelCiLogsDataset } from "./sentinel-ci-logs-dataset.js";

describe("sentinelCiLogsDataset", () => {
	it("reads SENTINEL_CI_LOGS_DATASET first", () => {
		const env = createEnvLookup({ SENTINEL_CI_LOGS_DATASET: "cli-logs", HOLOCRON_AXIOM_DATASET: "other" });
		expect(sentinelCiLogsDataset(env)).toBe("cli-logs");
	});

	it("then HOLOCRON_AXIOM_DATASET", () => {
		expect(sentinelCiLogsDataset(createEnvLookup({ HOLOCRON_AXIOM_DATASET: "named" }))).toBe("named");
	});

	it("then the CLI's default dataset, never Sentinel's own or the bare name", () => {
		expect(sentinelCiLogsDataset(createEnvLookup({}))).toBe(DEFAULT_CI_LOGS_DATASET);
		expect(DEFAULT_CI_LOGS_DATASET).toBe("holocron");
		expect(
			sentinelCiLogsDataset(createEnvLookup({ SENTINEL_AXIOM_DATASET: "sentinel", AXIOM_DATASET: "cli" }))
		).toBe("holocron");
	});
});
