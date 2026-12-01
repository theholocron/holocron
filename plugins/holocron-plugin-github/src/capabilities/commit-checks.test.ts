import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createGitHubClient } from "../rest.js";
import { commitChecksReader } from "./commit-checks.js";

const RUN = {
	id: 7,
	name: "test:unit / Conclusion",
	head_sha: "abc",
	status: "completed",
	conclusion: "success",
	html_url: "https://x/runs/7",
	details_url: null,
	started_at: "2026-11-22T10:01:00Z",
};

describe("commitChecksReader", () => {
	it("reads only the check runs when statuses are not asked for", async () => {
		const { fetch, calls } = stubFetch([{ status: 200, body: { check_runs: [RUN] } }]);
		const read = commitChecksReader(createGitHubClient({ token: "t", fetch }));
		const result = await read("o/r", "abc", false);
		expect(result.checkRuns.map((r) => r.name)).toEqual(["test:unit / Conclusion"]);
		expect(result.commitStatuses).toEqual([]);
		expect(calls).toHaveLength(1);
		expect(calls[0]?.url).toContain("/repos/o/r/commits/abc/check-runs");
	});

	it("also reads the commit's statuses when asked", async () => {
		const { fetch, calls } = stubFetch([
			{ status: 200, body: { check_runs: [RUN] } },
			{
				status: 200,
				body: [{ id: 1, context: "codecov/patch", state: "success", target_url: null, created_at: "t" }],
			},
		]);
		const read = commitChecksReader(createGitHubClient({ token: "t", fetch }));
		const result = await read("o/r", "abc", true);
		expect(result.commitStatuses).toEqual([{ context: "codecov/patch", state: "success", url: null }]);
		expect(calls[1]?.url).toContain("/repos/o/r/commits/abc/statuses");
	});
});
