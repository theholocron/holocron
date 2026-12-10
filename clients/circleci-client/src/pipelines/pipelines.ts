import type { RestClient } from "../utils.js";

/** A pipeline parameter value; CircleCI accepts a string, a number or a boolean. */
export type CircleciParameterValue = string | number | boolean;

/** What `POST /project/{slug}/pipeline` takes. `branch` and `tag` are mutually exclusive; both are optional. */
export interface TriggerPipelineInput {
	/** The branch to run on. For a pull request on GitHub, `pull/<number>/head` or `pull/<number>/merge`. */
	branch?: string;
	/** The tag to run on. Not with `branch`. */
	tag?: string;
	/** Pipeline parameters (at most 100 entries, key at most 128 and value at most 512 characters). */
	parameters?: Record<string, CircleciParameterValue>;
}

/** What `POST /project/{slug}/pipeline` answers with (201). */
export interface TriggeredPipeline {
	/** The pipeline's id. */
	id: string;
	/** The pipeline's state, `created` or `errored`. */
	state: string;
	/** The pipeline's number in the project. */
	number: number;
	/** When it was created, as an ISO timestamp. */
	created_at: string;
}

/** A branch or a tag, not both. */
export interface PipelineRef {
	/** The branch. */
	branch?: string;
	/** The tag. */
	tag?: string;
}

/** What `POST /project/{provider}/{organization}/{project}/pipeline/run` takes. */
export interface RunPipelineInput {
	/** The id of the pipeline definition to run (Project Settings > Pipelines). */
	definition_id?: string;
	/** Where the config file is read from. */
	config?: PipelineRef;
	/** What the `checkout` step checks out. */
	checkout?: PipelineRef;
	/** Pipeline parameters (the same limits as {@link TriggerPipelineInput}'s). */
	parameters?: Record<string, CircleciParameterValue>;
}

/** What `pipeline/run` answers: the pipeline it made (201), or only a `message` saying why it made none (200). */
export type RunPipelineResult = Partial<TriggeredPipeline> & {
	/** Why no pipeline was made, such as a CI skip in the commit. */
	message?: string;
};

/** A pipeline as `GET /project/{slug}/pipeline` lists it. Only the fields Holocron reads are typed; CircleCI sends more. */
export interface CircleciPipeline {
	/** The pipeline's id. */
	id: string;
	/** The pipeline's number in the project. */
	number: number;
	/** The pipeline's state. */
	state: string;
	/** When it was created, as an ISO timestamp. */
	created_at: string;
	/** Where the pipeline's commit came from. */
	vcs?: {
		/** The branch it ran on. */
		branch?: string;
		/** The commit it ran for. */
		revision?: string;
	};
}

/** A workflow as `GET /pipeline/{id}/workflow` lists it. */
export interface CircleciWorkflow {
	/** The workflow's id. */
	id: string;
	/** The workflow's name. */
	name: string;
	/** The id of the pipeline it belongs to. */
	pipeline_id: string;
	/** The pipeline's number in the project. */
	pipeline_number?: number;
	/** The workflow's status, such as `running`, `success`, `failed`, `canceled` or `on_hold`. */
	status: string;
	/** `org/repo` style slug of the project, such as `gh/theholocron/holocron`. */
	project_slug?: string;
	/** When it was created, as an ISO timestamp. */
	created_at: string;
	/** When it stopped, as an ISO timestamp; `null` while it is still going. */
	stopped_at?: string | null;
}

/** One page of a CircleCI list answer. */
interface Page<T> {
	/** The items on this page. */
	items?: T[];
	/** The token of the next page, or `null` on the last. */
	next_page_token?: string | null;
}

/** The most pages a list reads, so an answer that never ends its list cannot loop it forever. */
const MAX_PAGES = 20;

/** The `pipelines` group of the CircleCI client. */
export function pipelines(rest: RestClient) {
	return {
		/**
		 * Start a pipeline: `POST /project/{project-slug}/pipeline` with `{ branch | tag, parameters }`. The slug is
		 * `gh/<org>/<repo>` for a GitHub OAuth project. CircleCI documents this endpoint as not supporting a GitHub App or
		 * GitLab project, which must use the newer trigger API.
		 */
		trigger: (slug: string, input: TriggerPipelineInput = {}): Promise<TriggeredPipeline> =>
			rest.request<TriggeredPipeline>(`/project/${slug}/pipeline`, { method: "POST", body: input }),
		/**
		 * Start a pipeline of a pipeline definition: `POST /project/{provider}/{organization}/{project}/pipeline/run`.
		 * `slug` is the three-part project slug, which for a GitHub App project is `circleci/<org-id>/<project-id>`.
		 * This is the endpoint CircleCI recommends, and the only one that starts a GitHub App project's pipeline.
		 */
		run: (slug: string, input: RunPipelineInput = {}): Promise<RunPipelineResult> =>
			rest.request<RunPipelineResult>(`/project/${slug}/pipeline/run`, { method: "POST", body: input }),
		/**
		 * List the newest page of a project's pipelines: `GET /project/{project-slug}/pipeline`, narrowed to a branch when
		 * given. One page only (newest first); a list is for a status read, not for walking history.
		 */
		list: async (slug: string, opts: { branch?: string } = {}): Promise<CircleciPipeline[]> => {
			const page = await rest.request<Page<CircleciPipeline>>(`/project/${slug}/pipeline`, {
				...(opts.branch ? { query: { branch: opts.branch } } : {}),
			});
			return page.items ?? [];
		},
		/** Read one pipeline by its number in the project: `GET /project/{project-slug}/pipeline/{pipeline-number}`. */
		get: (slug: string, number: number): Promise<CircleciPipeline> =>
			rest.request<CircleciPipeline>(`/project/${slug}/pipeline/${number}`),
		/** List a pipeline's workflows: `GET /pipeline/{pipeline-id}/workflow`, following `next_page_token` to the end. */
		workflows: async (pipelineId: string): Promise<CircleciWorkflow[]> => {
			const found: CircleciWorkflow[] = [];
			let token: string | null | undefined;
			for (let page = 0; page < MAX_PAGES; page++) {
				const body: Page<CircleciWorkflow> = await rest.request<Page<CircleciWorkflow>>(
					`/pipeline/${encodeURIComponent(pipelineId)}/workflow`,
					{ ...(token ? { query: { "page-token": token } } : {}) }
				);
				found.push(...(body.items ?? []));
				token = body.next_page_token;
				if (!token) break;
			}
			return found;
		},
	};
}
