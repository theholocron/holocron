import { createEnvLookup } from "@theholocron/env-utils/lookup";
import { describe, expect, it } from "vitest";

import { sentinelCiLogsDataset } from "./sentinel-ci-logs-dataset.js";

describe("sentinelCiLogsDataset", () => {
	it("reads SENTINEL_CI_LOGS_DATASET", () => {
		expect(sentinelCiLogsDataset(createEnvLookup({ SENTINEL_CI_LOGS_DATASET: "cli-logs" }))).toBe("cli-logs");
	});

	it("is undefined when unset, even with Sentinel's own dataset or the bare name set", () => {
		expect(sentinelCiLogsDataset(createEnvLookup({}))).toBeUndefined();
		expect(
			sentinelCiLogsDataset(createEnvLookup({ SENTINEL_AXIOM_DATASET: "sentinel", AXIOM_DATASET: "cli" }))
		).toBeUndefined();
	});
});
