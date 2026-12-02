import { createEnvLookup } from "@theholocron/env-utils/lookup";
import { afterEach, describe, expect, it, vi } from "vitest";

import { sentinelAxiomRunLogsUrl } from "./sentinel-axiom-run-logs-url.js";

afterEach(() => {
	vi.unstubAllEnvs();
});

describe("sentinelAxiomRunLogsUrl", () => {
	it("reads the org and the dataset from Sentinel's settings", () => {
		const env = createEnvLookup({ HOLOCRON_AXIOM_ORG: "acme-org", SENTINEL_CI_LOGS_DATASET: "acme-dataset" });
		expect(sentinelAxiomRunLogsUrl("9", env)).toContain("https://app.axiom.co/acme-org/query?initForm=");
	});

	it("is undefined when either setting is missing", () => {
		expect(sentinelAxiomRunLogsUrl("9", createEnvLookup({ HOLOCRON_AXIOM_ORG: "o" }))).toBeUndefined();
		expect(sentinelAxiomRunLogsUrl("9", createEnvLookup({ SENTINEL_CI_LOGS_DATASET: "d" }))).toBeUndefined();
	});

	it("makes no link from Sentinel's own dataset when the CI logs one is not set", () => {
		const env = createEnvLookup({
			HOLOCRON_AXIOM_ORG: "o",
			SENTINEL_AXIOM_DATASET: "sentinel",
			AXIOM_DATASET: "cli",
		});
		expect(sentinelAxiomRunLogsUrl("9", env)).toBeUndefined();
	});

	it("reads the process environment when none is passed", () => {
		vi.stubEnv("HOLOCRON_AXIOM_ORG", "proc-org");
		vi.stubEnv("SENTINEL_CI_LOGS_DATASET", "proc-dataset");
		expect(sentinelAxiomRunLogsUrl("9")).toContain("https://app.axiom.co/proc-org/query");
	});
});
