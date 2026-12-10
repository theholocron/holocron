import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createCircleciClient } from "../rest.js";
import { CircleciCi, workflowStatus } from "./ci.js";

const target = { vcs: "gh", owner: "theholocron", repo: "holocron" };
const make = (responses: Parameters<typeof stubFetch>[0], t: typeof target | null = target) => {
	const { fetch, calls } = stubFetch(responses);
	return { calls, ci: new CircleciCi(() => createCircleciClient({ token: "t", fetch }), t ?? undefined) };
};
const wf = (over: Record<string, unknown> = {}) => ({
	id: "w1",
	name: "ci",
	pipeline_id: "p1",
	pipeline_number: 12,
	project_slug: "gh/theholocron/holocron",
	status: "success",
	created_at: "2026-12-09T10:00:00Z",
	stopped_at: "2026-12-09T10:05:00Z",
	...over,
});

describe("workflowStatus", () => {
	it.each([
		["success", "success"],
		["failed", "failure"],
		["error", "failure"],
		["unauthorized", "failure"],
		["running", "in_progress"],
		["failing", "in_progress"],
		["on_hold", "queued"],
		["not_run", "skipped"],
		["canceled", "cancelled"],
		["something_new", "completed"],
	])("maps %s to %s", (from, to) => {
		expect(workflowStatus(from)).toBe(to);
	});
});

describe("CircleciCi", () => {
	it("identifies itself as the circleci ci provider", () => {
		const { ci } = make([]);
		expect([ci.key, ci.providerName]).toEqual(["ci", "circleci"]);
	});

	it("startRun triggers a pipeline for the project with the branch and parameters", async () => {
		const { ci, calls } = make([{ status: 201, body: { id: "p9", state: "created", number: 3, created_at: "t" } }]);
		const started = await ci.startRun({ branch: "main", parameters: { holocron_cutover: true } });
		expect(started).toEqual({ id: "p9", number: 3, state: "created" });
		expect(calls[0]?.url).toBe("https://circleci.com/api/v2/project/gh/theholocron/holocron/pipeline");
		expect(calls[0]?.body).toEqual({ branch: "main", parameters: { holocron_cutover: true } });
	});

	it("startRun sends a tag and no branch", async () => {
		const { ci, calls } = make([{ status: 201, body: { id: "p9", state: "created", number: 3, created_at: "t" } }]);
		await ci.startRun({ tag: "v1" });
		expect(calls[0]?.body).toEqual({ tag: "v1" });
	});

	it("describeStartRun is the request startRun sends, with no call and no token value", async () => {
		const { ci, calls } = make([]);
		const described = ci.describeStartRun({ branch: "main", parameters: { holocron_cutover: true } });
		expect(described).toEqual({
			method: "POST",
			url: "https://circleci.com/api/v2/project/gh/theholocron/holocron/pipeline",
			headers: {
				accept: "application/json",
				"content-type": "application/json",
				"Circle-Token": "<HOLOCRON_CIRCLECI_TOKEN: not shown>",
			},
			body: { branch: "main", parameters: { holocron_cutover: true } },
		});
		expect(calls).toHaveLength(0);
	});

	it("describeStartRun follows the plugin's base URL", () => {
		const { fetch } = stubFetch([]);
		const ci = new CircleciCi(
			() => createCircleciClient({ token: "t", fetch }),
			target,
			"https://x.invalid/api/v2"
		);
		expect(ci.describeStartRun({}).url).toBe("https://x.invalid/api/v2/project/gh/theholocron/holocron/pipeline");
	});

	it("says what to set when the plugin has no project", async () => {
		const { ci } = make([], null);
		const err = await ci.startRun({}).catch((e: unknown) => e);
		expect((err as Error).message).toMatch(/does not know which project/);
	});

	it("listRuns reads the newest pipelines' workflows with the branch and commit of each", async () => {
		const { ci, calls } = make([
			{
				body: {
					items: [
						{
							id: "p1",
							number: 12,
							state: "created",
							created_at: "t",
							vcs: { branch: "main", revision: "abc" },
						},
					],
				},
			},
			{ body: { items: [wf(), wf({ id: "w2", status: "running", stopped_at: null })] } },
		]);
		const runs = await ci.listRuns({ branch: "main" });
		expect(calls[0]?.url).toBe("https://circleci.com/api/v2/project/gh/theholocron/holocron/pipeline?branch=main");
		expect(runs).toEqual([
			{
				id: "w1",
				workflowName: "ci",
				branch: "main",
				sha: "abc",
				status: "success",
				url: "https://app.circleci.com/pipelines/gh/theholocron/holocron/12/workflows/w1",
				startedAt: "2026-12-09T10:00:00Z",
				completedAt: "2026-12-09T10:05:00Z",
			},
			expect.objectContaining({ id: "w2", status: "in_progress" }),
		]);
		expect(runs[1]).not.toHaveProperty("completedAt");
	});

	it("listRuns filters by status, limits, and tolerates a pipeline with no vcs", async () => {
		const { ci } = make([
			{
				body: {
					items: [
						{ id: "p1", number: 12, state: "created", created_at: "t" },
						{ id: "p2", number: 11, state: "created", created_at: "t" },
					],
				},
			},
			{ body: { items: [wf({ status: "failed" }), wf({ id: "w2", status: "failed" }), wf({ id: "w3" })] } },
		]);
		const runs = await ci.listRuns({ limit: 1, status: "failure" });
		expect(runs).toHaveLength(1);
		expect(runs[0]).toMatchObject({ branch: "", sha: "", status: "failure" });
	});

	it("getRun reads the workflow and its pipeline", async () => {
		const { ci, calls } = make([
			{ body: wf() },
			{ body: { id: "p1", number: 12, vcs: { branch: "feat/x", revision: "def" } } },
		]);
		const run = await ci.getRun("w1");
		expect(run).toMatchObject({ id: "w1", branch: "feat/x", sha: "def" });
		expect(calls[1]?.url).toBe("https://circleci.com/api/v2/project/gh/theholocron/holocron/pipeline/12");
	});

	it("getRun without a pipeline number or a project slug leaves the branch and commit empty", async () => {
		const { ci } = make([{ body: wf({ pipeline_number: undefined, project_slug: undefined }) }]);
		const run = await ci.getRun(7);
		expect(run).toMatchObject({ branch: "", sha: "" });
		expect(run.url).toBe("https://app.circleci.com/pipelines/gh/theholocron/holocron//workflows/w1");
	});

	it("getRun falls back to the project's slug for the pipeline read", async () => {
		const { ci, calls } = make([{ body: wf({ project_slug: undefined }) }, { body: { id: "p1", number: 12 } }]);
		await ci.getRun("w1");
		expect(calls[1]?.url).toContain("/project/gh/theholocron/holocron/pipeline/12");
	});

	it("rerun runs the whole workflow, or from the failed job", async () => {
		const { ci, calls } = make([
			{ status: 202, body: { workflow_id: "w5" } },
			{ status: 202, body: { workflow_id: "w6" } },
		]);
		expect(await ci.rerun("w1")).toEqual({ id: "w5" });
		expect(await ci.rerun("w1", { fromFailed: true })).toEqual({ id: "w6" });
		expect(calls[0]?.body).toEqual({});
		expect(calls[1]?.body).toEqual({ from_failed: true });
	});

	it("listJobs maps each job and leaves out what it lacks", async () => {
		const { ci } = make([
			{
				body: {
					items: [
						{ id: "j1", name: "build", status: "success", job_number: 4, started_at: "a", stopped_at: "b" },
						{ id: "j2", name: "approve", status: "blocked", started_at: null, stopped_at: null },
					],
				},
			},
		]);
		expect(await ci.listJobs("w1")).toEqual([
			{ id: "j1", name: "build", status: "success", number: 4, startedAt: "a", completedAt: "b" },
			{ id: "j2", name: "approve", status: "blocked" },
		]);
	});
});
