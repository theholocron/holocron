import type { GitHubCheckRun, GitHubClient, GitHubWorkflowJob } from "@theholocron/github-client";
import { describe, expect, it, vi } from "vitest";

import { readFailedJobs } from "./read-failed-jobs.js";

const run = (id: number, over: Partial<GitHubCheckRun> = {}): GitHubCheckRun => ({
	id,
	name: `check-${id}`,
	head_sha: "abc",
	status: "completed",
	conclusion: "failure",
	html_url: `https://github.com/check/${id}`,
	details_url: `https://github.com/o/r/actions/runs/500/job/${id}`,
	...over,
});

function client(jobs: GitHubWorkflowJob[] | Error) {
	const listJobs = vi.fn(async (_repo: string, _runId: string) => {
		if (jobs instanceof Error) throw jobs;
		return jobs;
	});
	return { listJobs, client: { workflows: { listJobs } } as unknown as GitHubClient };
}

describe("readFailedJobs", () => {
	it("makes no request when no failed check is an Actions job", async () => {
		const { client: c, listJobs } = client([]);
		const result = await readFailedJobs({
			client: c,
			repo: "o/r",
			runs: [run(1, { details_url: "https://example.test/x" }), run(2, { details_url: undefined })],
		});
		expect(listJobs).not.toHaveBeenCalled();
		expect(result).toEqual({
			failed: [
				{ name: "check-1", url: "https://example.test/x" },
				{ name: "check-2", url: "https://github.com/check/2" },
			],
		});
	});

	it("links the job and names the first failed step, with one request", async () => {
		const { client: c, listJobs } = client([
			{
				id: 1,
				name: "lint",
				conclusion: "failure",
				html_url: "https://github.com/o/r/actions/runs/500/job/1?pr=3",
				steps: [
					{ name: "Checkout", conclusion: "success", number: 1 },
					{ name: "Lint", conclusion: "failure", number: 2 },
					{ name: "Cleanup", conclusion: "failure", number: 3 },
				],
			},
			{
				id: 2,
				name: "test",
				conclusion: "failure",
				html_url: null,
				steps: [{ name: "x", conclusion: "success", number: 1 }],
			},
			{ id: 3, name: "build", conclusion: "failure", html_url: "https://github.com/o/r/actions/runs/500/job/3" },
		]);
		const result = await readFailedJobs({
			client: c,
			repo: "o/r",
			runs: [run(1), run(2), run(3), run(4), run(5, { details_url: undefined })],
		});
		expect(listJobs).toHaveBeenCalledTimes(1);
		expect(listJobs).toHaveBeenCalledWith("o/r", "500");
		expect(result.runId).toBe("500");
		expect(result.failed).toEqual([
			{ name: "check-1", url: "https://github.com/o/r/actions/runs/500/job/1?pr=3", step: "Lint" },
			{ name: "check-2", url: "https://github.com/o/r/actions/runs/500/job/2" },
			{ name: "check-3", url: "https://github.com/o/r/actions/runs/500/job/3" },
			{ name: "check-4", url: "https://github.com/o/r/actions/runs/500/job/4" },
			{ name: "check-5", url: "https://github.com/check/5" },
		]);
	});

	it("keeps the links and the run when the jobs request fails", async () => {
		const { client: c } = client(new Error("403"));
		const result = await readFailedJobs({ client: c, repo: "o/r", runs: [run(1)] });
		expect(result).toEqual({
			runId: "500",
			failed: [{ name: "check-1", url: "https://github.com/o/r/actions/runs/500/job/1" }],
		});
	});

	it("takes the run of the first Actions job when an earlier check is not one", async () => {
		const { client: c, listJobs } = client([]);
		await readFailedJobs({
			client: c,
			repo: "o/r",
			runs: [run(1, { details_url: "https://example.test/x" }), run(2)],
		});
		expect(listJobs).toHaveBeenCalledWith("o/r", "500");
	});
});
