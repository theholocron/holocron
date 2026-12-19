import type { Ci, CiJob, CiRun, CiRunFilter, CiRunStatus } from "@theholocron/cli";
import type { GitHubClient, GitHubWorkflowRun } from "@theholocron/github-client";

export interface CiOptions {
	repo: string;
}

/** The GitHub implementation of the `ci` capability, backed by GitHub Actions workflow runs. */
export class GitHubCi implements Ci {
	/** Capability key, always `"ci"`. */
	readonly key = "ci" as const;
	/** Provider name, always `"github"`. */
	readonly providerName = "github";

	constructor(
		private readonly client: GitHubClient,
		private readonly opts: CiOptions
	) {}

	/** Lists workflow runs for the repo, optionally filtered by branch, status and limit. */
	async listRuns(filter?: CiRunFilter): Promise<CiRun[]> {
		const runs = await this.client.workflows.listRuns(this.opts.repo, {
			branch: filter?.branch,
			limit: filter?.limit,
			status: filter?.status,
		});
		return runs.map((r) => this.mapRun(r));
	}

	/** Fetches one workflow run by id. */
	async getRun(id: string | number): Promise<CiRun> {
		const raw = await this.client.workflows.getRun(this.opts.repo, id);
		return this.mapRun(raw);
	}

	/** Lists the jobs of one workflow run; a job's status is its conclusion once finished, else where it is (`queued`, `in_progress`, `waiting`). */
	async listJobs(id: string | number): Promise<CiJob[]> {
		const jobs = await this.client.workflows.listJobs(this.opts.repo, id);
		return jobs.map((job) => ({
			id: job.id,
			name: job.name,
			status: job.conclusion ?? job.status ?? "unknown",
			...(job.started_at ? { startedAt: job.started_at } : {}),
			...(job.completed_at ? { completedAt: job.completed_at } : {}),
		}));
	}

	private mapRun(raw: GitHubWorkflowRun): CiRun {
		const status: CiRunStatus =
			raw.status === "completed" && raw.conclusion
				? this.mapConclusion(raw.conclusion)
				: (raw.status as CiRunStatus);
		return {
			id: raw.id,
			workflowName: raw.name ?? raw.display_title,
			branch: raw.head_branch,
			sha: raw.head_sha,
			status,
			url: raw.html_url,
			startedAt: raw.created_at,
			...(raw.status === "completed" ? { completedAt: raw.updated_at } : {}),
		};
	}

	private mapConclusion(conclusion: string): CiRunStatus {
		switch (conclusion) {
			case "success":
			case "failure":
			case "cancelled":
			case "skipped":
				return conclusion;
			default:
				return "completed";
		}
	}
}
