import type { RestClient } from "../utils.js";
import { repoBase } from "../utils.js";

/** A workflow run as GitHub returns it, with only the fields this client reads. */
export interface GitHubWorkflowRun {
	/** The run's numeric id. */
	id: number;
	/** The workflow's name, or `null` when unnamed. */
	name: string | null;
	/** The run's display title. */
	display_title: string;
	/** The branch the run was triggered on. */
	head_branch: string;
	/** The commit SHA the run was triggered on. */
	head_sha: string;
	/** The run's status, e.g. `queued`, `in_progress` or `completed`. */
	status: string;
	/** The run's result once completed, or `null` before. */
	conclusion: string | null;
	/** The URL of the run's page on GitHub. */
	html_url: string;
	/** When the run was created, as an ISO 8601 timestamp. */
	created_at: string;
	/** When the run was last updated, as an ISO 8601 timestamp. */
	updated_at: string;
}

/** One step of a workflow job, as GitHub returns it. */
export interface GitHubWorkflowStep {
	/** The step's name. */
	name: string;
	/** The step's result once completed, or `null` before. */
	conclusion: string | null;
	/** The step's position in the job, starting at 1. */
	number: number;
}

/** A workflow job as GitHub returns it, with only the fields this client reads. */
export interface GitHubWorkflowJob {
	/** The job's numeric id (the id of its check run). */
	id: number;
	/** The job's name. */
	name: string;
	/** The job's result once completed, or `null` before. */
	conclusion: string | null;
	/** Where the job is: `queued`, `in_progress`, `waiting`, `pending` or `completed`. */
	status?: string;
	/** When the job started, as an ISO timestamp. */
	started_at?: string | null;
	/** When the job finished, as an ISO timestamp. */
	completed_at?: string | null;
	/** The URL of the job's page on GitHub. */
	html_url: string | null;
	/** The job's steps, absent while GitHub has not listed them. */
	steps?: GitHubWorkflowStep[];
}

/** Filters for listing workflow runs. */
export interface WorkflowRunFilter {
	/** Only runs on this branch. */
	branch?: string;
	/** The maximum number of runs to return. */
	limit?: number;
	/** Only runs with this status. */
	status?: string;
}

interface WorkflowJobsResponse {
	total_count: number;
	jobs: GitHubWorkflowJob[];
}

interface WorkflowRunsResponse {
	total_count: number;
	workflow_runs: GitHubWorkflowRun[];
}

export function workflows(rest: RestClient) {
	return {
		listRuns: (repo: string, filter?: WorkflowRunFilter): Promise<GitHubWorkflowRun[]> => {
			const params = new URLSearchParams();
			if (filter?.branch) params.set("branch", filter.branch);
			if (filter?.limit) params.set("per_page", String(filter.limit));
			if (filter?.status) params.set("status", filter.status);
			const qs = params.toString();
			const path = qs ? `${repoBase(repo)}/actions/runs?${qs}` : `${repoBase(repo)}/actions/runs`;
			return rest.request<WorkflowRunsResponse>(path).then((r: WorkflowRunsResponse) => r.workflow_runs);
		},

		getRun: (repo: string, id: string | number): Promise<GitHubWorkflowRun> =>
			rest.request<GitHubWorkflowRun>(`${repoBase(repo)}/actions/runs/${id}`),

		/** Lists the jobs of one run, steps included (one request, first page of up to 100 jobs). */
		listJobs: (repo: string, runId: string | number): Promise<GitHubWorkflowJob[]> =>
			rest
				.request<WorkflowJobsResponse>(`${repoBase(repo)}/actions/runs/${runId}/jobs?per_page=100`)
				.then((r: WorkflowJobsResponse) => r.jobs),

		/**
		 * Triggers a `workflow_dispatch` run. `workflowFile` is the workflow's
		 * filename (e.g. `"platform.dispatchedCheck.yml"`) — GitHub accepts the
		 * filename directly, no numeric workflow ID lookup needed. Fire-and-forget:
		 * the API returns `204` with no run ID, so callers needing to correlate
		 * the resulting run back to this call must pass their own correlation
		 * value through `inputs` (visible in the Actions UI/logs — never a secret).
		 */
		createWorkflowDispatch: (
			repo: string,
			workflowFile: string,
			ref: string,
			inputs?: Record<string, string>
		): Promise<void> =>
			rest.request<void>(`${repoBase(repo)}/actions/workflows/${workflowFile}/dispatches`, {
				method: "POST",
				body: { ref, inputs },
				expectNoContent: true,
			}),
	};
}
