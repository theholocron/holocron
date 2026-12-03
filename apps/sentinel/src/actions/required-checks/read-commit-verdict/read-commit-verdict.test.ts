import type { GitHubCheckRun } from "@theholocron/github-client";
import { describe, expect, it, vi } from "vitest";

import { readCommitVerdict } from "./read-commit-verdict.js";

const run = (over: Partial<GitHubCheckRun> & { id: number; name: string }) =>
	({
		status: "completed",
		conclusion: "success",
		started_at: "2026-11-30T10:00:00Z",
		html_url: `https://github.com/acme/demo/runs/${over.id}`,
		details_url: null,
		app: { slug: "github-actions" },
		...over,
	}) as unknown as GitHubCheckRun;

function setup(
	runs: GitHubCheckRun[],
	statuses: Array<{ context: string; state: string; target_url: string | null }> = []
) {
	const client = {
		checks: { listCheckRunsForRef: vi.fn(async () => runs) },
		statuses: { listCommitStatuses: vi.fn(async () => statuses) },
	};
	return client;
}

describe("readCommitVerdict", () => {
	it("is success when every required check's newest run passed, with one list of runs and none of statuses", async () => {
		const client = setup([
			run({ id: 1, name: "typecheck / Conclusion" }),
			run({ id: 2, name: "optional / x", conclusion: "failure" }),
		]);
		const out = await readCommitVerdict({
			client: client as never,
			repo: "acme/demo",
			sha: "abc",
			required: { expected: ["typecheck"], statuses: [] },
		});
		expect(out.state).toBe("success");
		expect(out.failing).toEqual([
			{ name: "optional / x", url: "https://github.com/acme/demo/runs/2", required: false },
		]);
		expect(client.checks.listCheckRunsForRef).toHaveBeenCalledWith("acme/demo", "abc");
		expect(client.statuses.listCommitStatuses).not.toHaveBeenCalled();
	});

	it("is failure as soon as a required check failed, and names it", async () => {
		const client = setup([
			run({ id: 1, name: "typecheck / Conclusion", conclusion: "failure", details_url: "https://ci/1" }),
			run({ id: 2, name: "test:unit / Conclusion", status: "in_progress", conclusion: null }),
		]);
		const out = await readCommitVerdict({
			client: client as never,
			repo: "acme/demo",
			sha: "abc",
			required: { expected: ["typecheck", "test:unit"], statuses: [] },
		});
		expect(out.state).toBe("failure");
		expect(out.failing[0]).toMatchObject({ name: "typecheck", required: true });
	});

	it("is pending for a required check that never posted and for a cancelled newest run", async () => {
		const never = await readCommitVerdict({
			client: setup([run({ id: 1, name: "typecheck / Conclusion" })]) as never,
			repo: "acme/demo",
			sha: "abc",
			required: { expected: ["typecheck", "test:unit"], statuses: [] },
		});
		expect(never.state).toBe("pending");
		const cancelled = await readCommitVerdict({
			client: setup([
				run({ id: 1, name: "typecheck / Conclusion" }),
				run({
					id: 2,
					name: "typecheck / Conclusion",
					conclusion: "cancelled",
					started_at: "2026-11-30T11:00:00Z",
				}),
			]) as never,
			repo: "acme/demo",
			sha: "abc",
			required: { expected: ["typecheck"], statuses: [] },
		});
		expect(cancelled.state).toBe("pending");
	});

	it("lists the commit's statuses only when the list names one, and a run with no start time still counts", async () => {
		const client = setup(
			[run({ id: 1, name: "typecheck / Conclusion", started_at: undefined, app: null })],
			[{ context: "codecov/patch", state: "success", target_url: null }]
		);
		const out = await readCommitVerdict({
			client: client as never,
			repo: "acme/demo",
			sha: "abc",
			required: { expected: ["typecheck"], statuses: ["codecov/patch"] },
		});
		expect(out.state).toBe("success");
		expect(client.statuses.listCommitStatuses).toHaveBeenCalledWith("acme/demo", "abc");
	});

	it("is none for an empty list, and uses the runs the caller already has without listing them", async () => {
		const client = setup([]);
		const out = await readCommitVerdict({
			client: client as never,
			repo: "acme/demo",
			sha: "abc",
			required: { expected: [], statuses: [] },
			checkRuns: [run({ id: 1, name: "typecheck / Conclusion" })],
		});
		expect(out.state).toBe("none");
		expect(client.checks.listCheckRunsForRef).not.toHaveBeenCalled();
	});
});
