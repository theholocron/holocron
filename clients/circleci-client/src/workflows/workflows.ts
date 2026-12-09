import type { CircleciWorkflow } from "../pipelines/pipelines.js";
import type { RestClient } from "../utils.js";

/** A job of a workflow, as `GET /workflow/{id}/job` lists it. */
export interface CircleciJob {
	/** The job's id. */
	id: string;
	/** The job's name. */
	name: string;
	/** The job's status, such as `success`, `failed`, `running`, `blocked` or `not_run`. */
	status: string;
	/** The job's number in the project; `undefined` for a job that has not started (an approval, a blocked job). */
	job_number?: number;
	/** `build` or `approval`. */
	type?: string;
	/** When it started, as an ISO timestamp. */
	started_at?: string | null;
	/** When it stopped, as an ISO timestamp. */
	stopped_at?: string | null;
}

/** What `POST /workflow/{id}/rerun` takes; every field is optional. */
export interface RerunWorkflowInput {
	/** Rerun from the failed job. Not with `jobs`. */
	from_failed?: boolean;
	/** The ids of the jobs to rerun. */
	jobs?: string[];
}

/** One page of `GET /workflow/{id}/job`. */
interface JobPage {
	/** The jobs on this page. */
	items?: CircleciJob[];
	/** The token of the next page, or `null` on the last. */
	next_page_token?: string | null;
}

/** The most pages a list reads, so an answer that never ends its list cannot loop it forever. */
const MAX_PAGES = 20;

/** The `workflows` group of the CircleCI client. */
export function workflows(rest: RestClient) {
	return {
		/** Read one workflow by its id: `GET /workflow/{id}`. */
		get: (id: string): Promise<CircleciWorkflow> =>
			rest.request<CircleciWorkflow>(`/workflow/${encodeURIComponent(id)}`),
		/** List a workflow's jobs: `GET /workflow/{id}/job`, following `next_page_token` to the end. */
		jobs: async (id: string): Promise<CircleciJob[]> => {
			const found: CircleciJob[] = [];
			let token: string | null | undefined;
			for (let page = 0; page < MAX_PAGES; page++) {
				const body: JobPage = await rest.request<JobPage>(`/workflow/${encodeURIComponent(id)}/job`, {
					...(token ? { query: { "page-token": token } } : {}),
				});
				found.push(...(body.items ?? []));
				token = body.next_page_token;
				if (!token) break;
			}
			return found;
		},
		/**
		 * Run a workflow again: `POST /workflow/{id}/rerun` (202, `{ workflow_id }`). With no input the whole workflow is
		 * rerun; `from_failed` reruns from the failed job.
		 */
		rerun: (id: string, input: RerunWorkflowInput = {}): Promise<{ workflow_id: string }> =>
			rest.request<{ workflow_id: string }>(`/workflow/${encodeURIComponent(id)}/rerun`, {
				method: "POST",
				body: input,
			}),
	};
}
