import { describe, expect, it } from "vitest";

import { axiomRunLogsUrl } from "./axiom-run-logs-url.js";

describe("axiomRunLogsUrl", () => {
	it("is a query on the dataset for github_run_id", () => {
		const url = new URL(axiomRunLogsUrl({ org: "acme-org", dataset: "acme-dataset", runId: "12345" })!);
		expect(url.origin + url.pathname).toBe("https://app.axiom.co/acme-org/query");
		expect(JSON.parse(url.searchParams.get("initForm")!)).toEqual({
			apl: `['acme-dataset'] | where github_run_id == "12345"`,
		});
	});

	it("escapes a quote in the dataset name", () => {
		const url = new URL(axiomRunLogsUrl({ org: "o", dataset: "a'b", runId: "1" })!);
		expect(JSON.parse(url.searchParams.get("initForm")!).apl).toContain("['a\\'b']");
	});

	it("is undefined without an org or without a dataset", () => {
		expect(axiomRunLogsUrl({ dataset: "d", runId: "1" })).toBeUndefined();
		expect(axiomRunLogsUrl({ org: "o", runId: "1" })).toBeUndefined();
	});
});
