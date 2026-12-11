import { ProviderApiError } from "@theholocron/http-client";
import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createCircleciClient } from "./index.js";

const TOKEN = "circleci-test-token";

describe("createCircleciClient", () => {
	it("sends the token in the Circle-Token header, not as a bearer token", async () => {
		const { fetch, calls } = stubFetch([{ body: { id: "u", login: "l" } }]);
		await createCircleciClient({ token: TOKEN, fetch }).me.get();
		expect(calls[0]?.headers["Circle-Token"]).toBe(TOKEN);
		expect(calls[0]?.headers.authorization).toBeUndefined();
		expect(calls[0]?.url).toBe("https://circleci.com/api/v2/me");
	});

	it("respects the baseUrl override", async () => {
		const { fetch, calls } = stubFetch([{ body: {} }]);
		await createCircleciClient({ token: TOKEN, baseUrl: "https://circleci.test.invalid/api/v2", fetch }).me.get();
		expect(calls[0]?.url).toBe("https://circleci.test.invalid/api/v2/me");
	});

	it("rejects with a ProviderApiError carrying the status", async () => {
		const { fetch } = stubFetch([{ status: 401, body: { message: "You must log in first." } }]);
		const err = await createCircleciClient({ token: TOKEN, fetch })
			.me.get()
			.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as ProviderApiError).status).toBe(401);
	});
});

describe("project settings", () => {
	const url = "https://circleci.com/api/v2/project/circleci/o/p/settings";

	it("reads them", async () => {
		const { fetch, calls } = stubFetch([{ body: { advanced: { setup_workflows: true, oss: true } } }]);
		const settings = await createCircleciClient({ token: TOKEN, fetch }).projects.settings("circleci/o/p");
		expect(settings.advanced.setup_workflows).toBe(true);
		expect(calls[0]?.method).toBe("GET");
		expect(calls[0]?.url).toBe(url);
	});

	it("changes only what it is given", async () => {
		const { fetch, calls } = stubFetch([{ body: { advanced: { setup_workflows: true } } }]);
		await createCircleciClient({ token: TOKEN, fetch }).projects.updateSettings("circleci/o/p", {
			advanced: { setup_workflows: true },
		});
		expect(calls[0]?.method).toBe("PATCH");
		expect(calls[0]?.url).toBe(url);
		expect(calls[0]?.body).toEqual({ advanced: { setup_workflows: true } });
	});
});

describe("pipelines", () => {
	it("triggers a pipeline with a branch and parameters", async () => {
		const { fetch, calls } = stubFetch([
			{ status: 201, body: { id: "p1", state: "created", number: 7, created_at: "t" } },
		]);
		const made = await createCircleciClient({ token: TOKEN, fetch }).pipelines.trigger("gh/theholocron/holocron", {
			branch: "main",
			parameters: { holocron_cutover: true },
		});
		expect(made.number).toBe(7);
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toBe("https://circleci.com/api/v2/project/gh/theholocron/holocron/pipeline");
		expect(calls[0]?.body).toEqual({ branch: "main", parameters: { holocron_cutover: true } });
	});

	it("triggers with an empty body when given no input", async () => {
		const { fetch, calls } = stubFetch([
			{ status: 201, body: { id: "p1", state: "created", number: 1, created_at: "t" } },
		]);
		await createCircleciClient({ token: TOKEN, fetch }).pipelines.trigger("gh/o/r");
		expect(calls[0]?.body).toEqual({});
	});

	it("lists pipelines, narrowed to a branch", async () => {
		const { fetch, calls } = stubFetch([
			{ body: { items: [{ id: "p1", number: 2, state: "created", created_at: "t" }] } },
		]);
		const list = await createCircleciClient({ token: TOKEN, fetch }).pipelines.list("gh/o/r", { branch: "feat/x" });
		expect(list).toHaveLength(1);
		expect(calls[0]?.url).toBe("https://circleci.com/api/v2/project/gh/o/r/pipeline?branch=feat%2Fx");
	});

	it("reads one pipeline by number", async () => {
		const { fetch, calls } = stubFetch([
			{ body: { id: "p1", number: 9, vcs: { branch: "main", revision: "abc" } } },
		]);
		const one = await createCircleciClient({ token: TOKEN, fetch }).pipelines.get("gh/o/r", 9);
		expect(one.vcs?.revision).toBe("abc");
		expect(calls[0]?.url).toBe("https://circleci.com/api/v2/project/gh/o/r/pipeline/9");
	});

	it("reads one workflow", async () => {
		const { fetch, calls } = stubFetch([{ body: { id: "w1", name: "ci", pipeline_id: "p", status: "success" } }]);
		const one = await createCircleciClient({ token: TOKEN, fetch }).workflows.get("w1");
		expect(one.name).toBe("ci");
		expect(calls[0]?.url).toBe("https://circleci.com/api/v2/workflow/w1");
	});

	it("lists pipelines with no branch and tolerates a missing items field", async () => {
		const { fetch, calls } = stubFetch([{ body: {} }]);
		expect(await createCircleciClient({ token: TOKEN, fetch }).pipelines.list("gh/o/r")).toEqual([]);
		expect(calls[0]?.url).toBe("https://circleci.com/api/v2/project/gh/o/r/pipeline");
	});

	it("lists a pipeline's workflows across pages", async () => {
		const { fetch, calls } = stubFetch([
			{
				body: {
					items: [{ id: "w1", name: "a", pipeline_id: "p", status: "success", created_at: "t" }],
					next_page_token: "n1",
				},
			},
			{
				body: {
					items: [{ id: "w2", name: "b", pipeline_id: "p", status: "running", created_at: "t" }],
					next_page_token: null,
				},
			},
		]);
		const found = await createCircleciClient({ token: TOKEN, fetch }).pipelines.workflows("p");
		expect(found.map((w) => w.id)).toEqual(["w1", "w2"]);
		expect(calls[0]?.url).toBe("https://circleci.com/api/v2/pipeline/p/workflow");
		expect(calls[1]?.url).toBe("https://circleci.com/api/v2/pipeline/p/workflow?page-token=n1");
	});

	it("tolerates a workflow page with no items", async () => {
		const { fetch } = stubFetch([{ body: {} }]);
		expect(await createCircleciClient({ token: TOKEN, fetch }).pipelines.workflows("p")).toEqual([]);
	});

	it("stops after the page limit when the token never ends", async () => {
		const { fetch, calls } = stubFetch(
			Array.from({ length: 25 }, () => ({ body: { items: [], next_page_token: "again" } }))
		);
		await createCircleciClient({ token: TOKEN, fetch }).pipelines.workflows("p");
		expect(calls).toHaveLength(20);
	});
});

describe("workflows", () => {
	it("lists a workflow's jobs across pages", async () => {
		const { fetch, calls } = stubFetch([
			{ body: { items: [{ id: "j1", name: "build", status: "success", job_number: 4 }], next_page_token: "n" } },
			{ body: { items: [{ id: "j2", name: "test", status: "failed", job_number: 5 }] } },
		]);
		const jobs = await createCircleciClient({ token: TOKEN, fetch }).workflows.jobs("w1");
		expect(jobs.map((j) => j.name)).toEqual(["build", "test"]);
		expect(calls[1]?.url).toBe("https://circleci.com/api/v2/workflow/w1/job?page-token=n");
	});

	it("tolerates a job page with no items", async () => {
		const { fetch } = stubFetch([{ body: {} }]);
		expect(await createCircleciClient({ token: TOKEN, fetch }).workflows.jobs("w1")).toEqual([]);
	});

	it("stops after the page limit when the token never ends", async () => {
		const { fetch, calls } = stubFetch(
			Array.from({ length: 25 }, () => ({ body: { items: [], next_page_token: "again" } }))
		);
		await createCircleciClient({ token: TOKEN, fetch }).workflows.jobs("w1");
		expect(calls).toHaveLength(20);
	});

	it("reruns a workflow from the failed job", async () => {
		const { fetch, calls } = stubFetch([{ status: 202, body: { workflow_id: "w9" } }]);
		const out = await createCircleciClient({ token: TOKEN, fetch }).workflows.rerun("w1", { from_failed: true });
		expect(out.workflow_id).toBe("w9");
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toBe("https://circleci.com/api/v2/workflow/w1/rerun");
		expect(calls[0]?.body).toEqual({ from_failed: true });
	});

	it("reruns the whole workflow when given no input", async () => {
		const { fetch, calls } = stubFetch([{ status: 202, body: { workflow_id: "w1" } }]);
		await createCircleciClient({ token: TOKEN, fetch }).workflows.rerun("w1");
		expect(calls[0]?.body).toEqual({});
	});
});

describe("pipelines.run", () => {
	it("posts to the pipeline/run endpoint of the three-part slug", async () => {
		const { fetch, calls } = stubFetch([
			{ status: 201, body: { id: "p", state: "created", number: 2, created_at: "t" } },
			{ body: { message: "skipped" } },
		]);
		const client = createCircleciClient({ token: TOKEN, fetch });
		await client.pipelines.run("circleci/org/proj", { definition_id: "d", config: { branch: "main" } });
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toBe("https://circleci.com/api/v2/project/circleci/org/proj/pipeline/run");
		expect(calls[0]?.body).toEqual({ definition_id: "d", config: { branch: "main" } });
		expect(await client.pipelines.run("circleci/org/proj")).toEqual({ message: "skipped" });
		expect(calls[1]?.body).toEqual({});
	});
});

describe("projects", () => {
	const make = (responses: Parameters<typeof stubFetch>[0]) => {
		const { fetch, calls } = stubFetch(responses);
		return { calls, projects: createCircleciClient({ token: TOKEN, fetch }).projects };
	};
	const url = "https://circleci.com/api/v2/project/circleci/org/proj";

	it("reads a project and its pipeline definitions", async () => {
		const { calls, projects } = make([
			{ body: { id: "uuid", slug: "circleci/org/proj", name: "p" } },
			{ body: { items: [{ id: "d1" }] } },
			{ body: {} },
		]);
		expect((await projects.get("circleci/org/proj")).id).toBe("uuid");
		expect(await projects.pipelineDefinitions("uuid")).toEqual([{ id: "d1" }]);
		expect(await projects.pipelineDefinitions("uuid")).toEqual([]);
		expect(calls[0]?.url).toBe(url);
		expect(calls[1]?.url).toBe("https://circleci.com/api/v2/projects/uuid/pipeline-definitions");
	});

	it("lists every page of environment variables", async () => {
		const { calls, projects } = make([
			{ body: { items: [{ name: "A", value: "xxxx" }], next_page_token: "n" } },
			{ body: { next_page_token: null } },
		]);
		expect(await projects.envVars("circleci/org/proj")).toEqual([{ name: "A", value: "xxxx" }]);
		expect(calls.map((call) => call.url)).toEqual([`${url}/envvar`, `${url}/envvar?page-token=n`]);
	});

	it("stops reading after twenty pages", async () => {
		const { calls, projects } = make(
			Array.from({ length: 21 }, () => ({ body: { items: [], next_page_token: "n" } }))
		);
		await projects.envVars("circleci/org/proj");
		expect(calls).toHaveLength(20);
	});

	it("creates and deletes a variable", async () => {
		const { calls, projects } = make([
			{ status: 201, body: { name: "A", value: "xxxx" } },
			{ body: { message: "ok" } },
		]);
		await projects.createEnvVar("circleci/org/proj", "A", "on");
		await projects.deleteEnvVar("circleci/org/proj", "A");
		expect([calls[0]?.method, calls[0]?.url, calls[0]?.body]).toEqual([
			"POST",
			`${url}/envvar`,
			{ name: "A", value: "on" },
		]);
		expect([calls[1]?.method, calls[1]?.url]).toEqual(["DELETE", `${url}/envvar/A`]);
	});
});
