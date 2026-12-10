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

describe("CircleciCi: a GitHub App project", () => {
	const app = { vcs: "circleci", owner: "org-id", repo: "proj-id" };
	const url = "https://circleci.com/api/v2/project/circleci/org-id/proj-id";
	const started = { status: 201, body: { id: "p1", state: "created", number: 4, created_at: "t" } };
	const make = (responses: Parameters<typeof stubFetch>[0], definition?: string) => {
		const { fetch, calls } = stubFetch(responses);
		const client = () => createCircleciClient({ token: "t", fetch });
		return { calls, ci: new CircleciCi(client, app, undefined, definition) };
	};
	const definitions = (...items: object[]) => [{ body: { id: "uuid" } }, { body: { items } }];

	it("starts through pipeline/run with the project's only definition", async () => {
		const { ci, calls } = make([...definitions({ id: "d1" }), started]);
		expect(await ci.startRun({ branch: "main", parameters: { holocron_cutover: true } })).toEqual({
			id: "p1",
			number: 4,
			state: "created",
		});
		expect(calls[2]?.url).toBe(`${url}/pipeline/run`);
		expect(calls[2]?.body).toEqual({
			definition_id: "d1",
			config: { branch: "main" },
			checkout: { branch: "main" },
			parameters: { holocron_cutover: true },
		});
	});

	it("picks the definition that reads .circleci/config.yml among several, with a tag", async () => {
		const { ci, calls } = make([
			...definitions(
				{ id: "d1", config_source: { file_path: ".circleci/other.yml" } },
				{ id: "d2", config_source: { file_path: ".circleci/config.yml" } }
			),
			{ status: 201, body: { id: "p1" } },
		]);
		expect(await ci.startRun({ tag: "v1" })).toEqual({ id: "p1" });
		expect(calls[2]?.body).toEqual({ definition_id: "d2", config: { tag: "v1" }, checkout: { tag: "v1" } });
	});

	it("uses the definition it was given and reads nothing", async () => {
		const { ci, calls } = make([started], "d9");
		await ci.startRun({ branch: "main" });
		expect(calls).toHaveLength(1);
		expect(calls[0]?.body).toMatchObject({ definition_id: "d9" });
	});

	it.each([
		["none", [], /found: none/],
		["two unnamed", [{ id: "d1" }, { id: "d2" }], /unnamed \(d1\), unnamed \(d2\)/],
		[
			"two for the same file",
			[
				{ id: "d1", name: "a", config_source: { file_path: ".circleci/config.yml" } },
				{ id: "d2", name: "b", config_source: { file_path: ".circleci/config.yml" } },
			],
			/HOLOCRON_CIRCLECI_PIPELINE_DEFINITION/,
		],
	])("fails when it cannot choose a definition (%s)", async (_name, items, message) => {
		const { ci } = make(definitions(...items));
		const err = await ci.startRun({}).catch((e: unknown) => e);
		expect((err as Error).message).toMatch(message);
	});

	it.each([
		[{ message: "CI skip" }, "CircleCI started no pipeline: CI skip"],
		[{}, "CircleCI started no pipeline: it gave no reason"],
	])("fails when CircleCI answers no pipeline", async (body, message) => {
		const { ci } = make([{ body }], "d1");
		const err = await ci.startRun({}).catch((e: unknown) => e);
		expect((err as Error).message).toBe(message);
	});

	it("describes the pipeline/run request with no call", () => {
		const { ci, calls } = make([]);
		expect(ci.describeStartRun({ branch: "main" })).toMatchObject({
			method: "POST",
			url: `${url}/pipeline/run`,
			body: { definition_id: "<read from the project when sent>", checkout: { branch: "main" } },
		});
		expect(make([], "d9").ci.describeStartRun({}).body).toMatchObject({ definition_id: "d9" });
		expect(calls).toHaveLength(0);
	});
});

describe("CircleciCi: project variables", () => {
	const url = "https://circleci.com/api/v2/project/gh/theholocron/holocron/envvar";

	it("reads one variable by name, or undefined", async () => {
		const items = [{ name: "A", value: "xxxxon" }];
		const { ci } = make([{ body: { items } }, { body: { items } }]);
		expect(await ci.getVariable("A")).toEqual({ name: "A", maskedValue: "xxxxon" });
		expect(await ci.getVariable("B")).toBeUndefined();
	});

	it("sets and deletes a variable", async () => {
		const { ci, calls } = make([{ status: 201, body: {} }, { body: {} }]);
		await ci.setVariable("A", "on");
		await ci.deleteVariable("A");
		expect([calls[0]?.method, calls[0]?.url]).toEqual(["POST", url]);
		expect([calls[1]?.method, calls[1]?.url]).toEqual(["DELETE", `${url}/A`]);
	});

	it("describes a set and a delete with no call and no token value", () => {
		const { ci, calls } = make([]);
		expect(ci.describeVariableChange("A", "on")).toEqual({
			method: "POST",
			url,
			headers: {
				accept: "application/json",
				"content-type": "application/json",
				"Circle-Token": "<HOLOCRON_CIRCLECI_TOKEN: not shown>",
			},
			body: { name: "A", value: "on" },
		});
		expect(ci.describeVariableChange("A")).toEqual({
			method: "DELETE",
			url: `${url}/A`,
			headers: { accept: "application/json", "Circle-Token": "<HOLOCRON_CIRCLECI_TOKEN: not shown>" },
			body: undefined,
		});
		expect(calls).toHaveLength(0);
	});
});
