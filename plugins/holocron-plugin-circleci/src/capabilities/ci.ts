import type {
	Ci,
	CiJob,
	CiRequestDescription,
	CiRerunOptions,
	CiRun,
	CiRunFilter,
	CiRunStatus,
	CiStartedRun,
	CiStartInput,
	CiVariable,
} from "@theholocron/cli";

import type {
	CircleciClient,
	CircleciPipelineDefinition,
	CircleciWorkflow,
	RunPipelineInput,
	TriggerPipelineInput,
} from "../rest.js";
import { type CircleciTarget, requireSlug } from "../target.js";

/** The pipelines `listRuns` reads workflows for; each costs one more call. */
const DEFAULT_PIPELINES = 5;

/** CircleCI's API v2 address, which the client defaults to as well. */
const DEFAULT_BASE_URL = "https://circleci.com/api/v2";

/** The body `POST /project/{slug}/pipeline` takes, from a start input: only the fields that are set. */
function startBody(input: CiStartInput): TriggerPipelineInput {
	return {
		...(input.branch !== undefined ? { branch: input.branch } : {}),
		...(input.tag !== undefined ? { tag: input.tag } : {}),
		...(input.parameters !== undefined ? { parameters: input.parameters } : {}),
	};
}

/** The slug prefix of a GitHub App (or GitLab) project, which only the `pipeline/run` endpoint can start. */
const APP_VCS = "circleci";

/** The config file `holocron sync` writes, which picks the pipeline definition when a project has several. */
const CONFIG_PATH = ".circleci/config.yml";

/** What a dry run shows for a pipeline definition id that is only read when the request is sent. */
const DEFINITION_PLACEHOLDER = "<read from the project when sent>";

/** The body `pipeline/run` takes: the config is read from, and the code checked out at, the same branch or tag. */
function runBody(input: CiStartInput, definition: string): RunPipelineInput {
	const at = {
		...(input.branch !== undefined ? { branch: input.branch } : {}),
		...(input.tag !== undefined ? { tag: input.tag } : {}),
	};
	return {
		definition_id: definition,
		config: at,
		checkout: at,
		...(input.parameters !== undefined ? { parameters: input.parameters } : {}),
	};
}

/** The one definition to run: the only one, or the only one that reads {@link CONFIG_PATH}. */
function pickDefinition(definitions: CircleciPipelineDefinition[]): string {
	const matching =
		definitions.length > 1
			? definitions.filter((definition) => definition.config_source?.file_path === CONFIG_PATH)
			: definitions;
	const [only, ...more] = matching;
	if (only && more.length === 0) return only.id;
	const found = definitions.map((definition) => `${definition.name ?? "unnamed"} (${definition.id})`).join(", ");
	throw new Error(
		`cannot tell which pipeline definition to run (found: ${found || "none"}); set HOLOCRON_CIRCLECI_PIPELINE_DEFINITION to its id`
	);
}

/**
 * Maps a CircleCI workflow status to the capability's: `success` and `failed` are the outcomes, `running` and `failing`
 * are still going, `on_hold` waits on an approval, `not_run` never ran, `canceled` was stopped, and `error` and
 * `unauthorized` are failures. Anything CircleCI adds later reads as a finished run (`completed`), as GitHub's does.
 */
export function workflowStatus(status: string): CiRunStatus {
	switch (status) {
		case "success":
			return "success";
		case "failed":
		case "error":
		case "unauthorized":
			return "failure";
		case "running":
		case "failing":
			return "in_progress";
		case "on_hold":
			return "queued";
		case "not_run":
			return "skipped";
		case "canceled":
			return "cancelled";
		default:
			return "completed";
	}
}

/**
 * The CircleCI implementation of the `ci` capability (spec `tech-circleci-ci-provider`, #3158), over API v2. A "run" is
 * a workflow, as it is for GitHub; `startRun` starts a pipeline, which CircleCI answers before it has any workflow.
 * Nothing here reads a job's output: CircleCI's API v2 documents no endpoint for it, so `listJobs` is as far as it goes.
 */
export class CircleciCi implements Ci {
	/** Capability key, always `"ci"`. */
	readonly key = "ci" as const;
	/** Provider name, always `"circleci"`. */
	readonly providerName = "circleci";

	constructor(
		private readonly client: () => CircleciClient,
		private readonly target: CircleciTarget | undefined,
		private readonly baseUrl: string = DEFAULT_BASE_URL,
		private readonly definition?: string
	) {}

	/** The project's slug, or an error that says what to set when the plugin was given no repository. */
	private slug(): string {
		return requireSlug(this.target);
	}

	/**
	 * Starts a pipeline for a branch or tag with the given parameters; answers the pipeline, not a workflow. A GitHub App
	 * project (`circleci/...`) is started through `pipeline/run`, with its pipeline definition; any other through
	 * `POST /project/{slug}/pipeline`.
	 */
	async startRun(input: CiStartInput): Promise<CiStartedRun> {
		const client = this.client();
		const slug = this.slug();
		if (this.target?.vcs !== APP_VCS) {
			const made = await client.pipelines.trigger(slug, startBody(input));
			return { id: made.id, number: made.number, state: made.state };
		}
		const definition =
			this.definition ??
			pickDefinition(await client.projects.pipelineDefinitions((await client.projects.get(slug)).id));
		const made = await client.pipelines.run(slug, runBody(input, definition));
		if (made.id === undefined) {
			throw new Error(`CircleCI started no pipeline: ${made.message ?? "it gave no reason"}`);
		}
		return {
			id: made.id,
			...(made.number !== undefined ? { number: made.number } : {}),
			...(made.state !== undefined ? { state: made.state } : {}),
		};
	}

	/**
	 * The request {@link CircleciCi.startRun} sends, built with no token and no call: the method, the address, the
	 * headers with the `Circle-Token` value left out, and the body.
	 */
	describeStartRun(input: CiStartInput): CiRequestDescription {
		const app = this.target?.vcs === APP_VCS;
		return this.describe(
			"POST",
			app ? `/project/${this.slug()}/pipeline/run` : `/project/${this.slug()}/pipeline`,
			app ? runBody(input, this.definition ?? DEFINITION_PLACEHOLDER) : startBody(input)
		);
	}

	/** One project environment variable, its value masked, or `undefined` when the project does not have it. */
	async getVariable(name: string): Promise<CiVariable | undefined> {
		const found = (await this.client().projects.envVars(this.slug())).find((variable) => variable.name === name);
		return found === undefined ? undefined : { name: found.name, maskedValue: found.value };
	}

	/** Creates or replaces a project environment variable, which every job of the project then sees. */
	async setVariable(name: string, value: string): Promise<void> {
		await this.client().projects.createEnvVar(this.slug(), name, value);
	}

	/** Removes a project environment variable. */
	async deleteVariable(name: string): Promise<void> {
		await this.client().projects.deleteEnvVar(this.slug(), name);
	}

	/** The request {@link CircleciCi.setVariable} or {@link CircleciCi.deleteVariable} sends, with no token and no call. */
	describeVariableChange(name: string, value?: string): CiRequestDescription {
		return value === undefined
			? this.describe("DELETE", `/project/${this.slug()}/envvar/${name}`)
			: this.describe("POST", `/project/${this.slug()}/envvar`, { name, value });
	}

	/** Whether the project's "Enable dynamic config using setup workflows" setting is on. */
	async getDynamicConfig(): Promise<boolean> {
		return (await this.client().projects.settings(this.slug())).advanced.setup_workflows === true;
	}

	/**
	 * Turns that setting on, sending that one field. CircleCI answers with the settings as they are now, so an answer
	 * that still has it off is an error rather than a success.
	 */
	async enableDynamicConfig(): Promise<void> {
		const now = await this.client().projects.updateSettings(this.slug(), { advanced: { setup_workflows: true } });
		if (now.advanced.setup_workflows !== true) {
			throw new Error("CircleCI accepted the change but the setting is still off");
		}
	}

	private describe(method: string, path: string, body?: unknown): CiRequestDescription {
		return {
			method,
			url: `${this.baseUrl}${path}`,
			headers: {
				accept: "application/json",
				...(body === undefined ? {} : { "content-type": "application/json" }),
				"Circle-Token": "<HOLOCRON_CIRCLECI_TOKEN: not shown>",
			},
			body,
		};
	}

	/**
	 * Lists the workflows of the project's newest pipelines (the newest {@link DEFAULT_PIPELINES}, newest first),
	 * narrowed by branch and status, and cut to `limit` workflows when given.
	 */
	async listRuns(filter?: CiRunFilter): Promise<CiRun[]> {
		const client = this.client();
		const pipelines = (
			await client.pipelines.list(this.slug(), filter?.branch ? { branch: filter.branch } : {})
		).slice(0, DEFAULT_PIPELINES);
		const runs: CiRun[] = [];
		for (const pipeline of pipelines) {
			for (const workflow of await client.pipelines.workflows(pipeline.id)) {
				runs.push(this.mapRun(workflow, pipeline.vcs?.branch ?? "", pipeline.vcs?.revision ?? ""));
			}
		}
		const wanted = filter?.status ? runs.filter((run) => run.status === filter.status) : runs;
		return filter?.limit === undefined ? wanted : wanted.slice(0, filter.limit);
	}

	/** Reads one workflow by id, and its pipeline for the branch and commit the workflow does not carry. */
	async getRun(id: string | number): Promise<CiRun> {
		const client = this.client();
		const workflow = await client.workflows.get(String(id));
		const pipeline =
			workflow.pipeline_number === undefined
				? undefined
				: await client.pipelines.get(workflow.project_slug ?? this.slug(), workflow.pipeline_number);
		return this.mapRun(workflow, pipeline?.vcs?.branch ?? "", pipeline?.vcs?.revision ?? "");
	}

	/** Runs a workflow again: all of it, or from its failed job. Answers the id of the workflow it started. */
	async rerun(id: string | number, options?: CiRerunOptions): Promise<{ id: string | number }> {
		const made = await this.client().workflows.rerun(String(id), options?.fromFailed ? { from_failed: true } : {});
		return { id: made.workflow_id };
	}

	/** The jobs of one workflow with their status. */
	async listJobs(id: string | number): Promise<CiJob[]> {
		const jobs = await this.client().workflows.jobs(String(id));
		return jobs.map((job) => ({
			id: job.id,
			name: job.name,
			status: job.status,
			...(job.job_number !== undefined ? { number: job.job_number } : {}),
			...(job.started_at ? { startedAt: job.started_at } : {}),
			...(job.stopped_at ? { completedAt: job.stopped_at } : {}),
		}));
	}

	private mapRun(workflow: CircleciWorkflow, branch: string, sha: string): CiRun {
		return {
			id: workflow.id,
			workflowName: workflow.name,
			branch,
			sha,
			status: workflowStatus(workflow.status),
			url: this.runUrl(workflow),
			startedAt: workflow.created_at,
			...(workflow.stopped_at ? { completedAt: workflow.stopped_at } : {}),
		};
	}

	/**
	 * The workflow's page in CircleCI's web app. The pattern `https://app.circleci.com/pipelines/<slug>/<number>/workflows/<id>`
	 * is the one the app shows in its address bar; it is not in the API reference, so it is built here and not verified.
	 */
	private runUrl(workflow: CircleciWorkflow): string {
		const slug = workflow.project_slug ?? this.slug();
		return `https://app.circleci.com/pipelines/${slug}/${workflow.pipeline_number ?? ""}/workflows/${workflow.id}`;
	}
}
