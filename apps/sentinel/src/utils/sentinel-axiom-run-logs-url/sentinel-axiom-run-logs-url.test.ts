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

	it("falls back to the CLI's dataset when no dataset is set, and is undefined without the organization", () => {
		expect(sentinelAxiomRunLogsUrl("9", createEnvLookup({ HOLOCRON_AXIOM_ORG: "o" }))).toContain(
			"https://app.axiom.co/o/query?initForm="
		);
		expect(sentinelAxiomRunLogsUrl("9", createEnvLookup({ SENTINEL_CI_LOGS_DATASET: "d" }))).toBeUndefined();
	});

	it("uses the CLI's dataset, not Sentinel's own, when the override is not set", () => {
		const env = createEnvLookup({
			HOLOCRON_AXIOM_ORG: "o",
			SENTINEL_AXIOM_DATASET: "sentinel",
			AXIOM_DATASET: "cli",
		});
		const url = sentinelAxiomRunLogsUrl("9", env)!;
		expect(decodeURIComponent(url)).toContain("['holocron']");
		expect(decodeURIComponent(url)).not.toContain("sentinel");
	});

	it("reads the process environment when none is passed", () => {
		vi.stubEnv("HOLOCRON_AXIOM_ORG", "proc-org");
		vi.stubEnv("SENTINEL_CI_LOGS_DATASET", "proc-dataset");
		expect(sentinelAxiomRunLogsUrl("9")).toContain("https://app.axiom.co/proc-org/query");
	});
});
