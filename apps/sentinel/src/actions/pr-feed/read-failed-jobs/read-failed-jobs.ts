import type { ReadFailedJobsInput, ReadFailedJobsResult } from "./read-failed-jobs.type.js";

/** An Actions job's page: `.../actions/runs/<run id>/job/<job id>`. */
const JOB_URL = /\/actions\/runs\/(\d+)\/job\/(\d+)/;

/**
 * The failed checks as the CI message lists them: each one's link (an Actions check run's `details_url` is its job's
 * page) and, when GitHub lists them, its first failed step.
 *
 * It makes one request, `workflows.listJobs`, for the run of the first Actions job among the failed checks, and none
 * when no failed check is an Actions job; the other failed jobs are named only when they are in that same run, and
 * otherwise keep their link and no step. A failed request leaves every check without a step; it never throws.
 */
export async function readFailedJobs(input: ReadFailedJobsInput): Promise<ReadFailedJobsResult> {
	const failed = input.runs.map((c) => ({ name: c.name, url: c.details_url ?? c.html_url }));
	const runId = input.runs.map((c) => JOB_URL.exec(c.details_url ?? "")?.[1]).find((id) => id !== undefined);
	if (runId === undefined) return { failed };
	try {
		const jobs = await input.client.workflows.listJobs(input.repo, runId);
		const byId = new Map(jobs.map((job) => [String(job.id), job]));
		return {
			runId,
			failed: input.runs.map((c) => {
				const job = byId.get(JOB_URL.exec(c.details_url ?? "")?.[2] ?? "");
				const step = job?.steps?.find((s) => s.conclusion === "failure")?.name;
				return {
					name: c.name,
					url: c.details_url ?? c.html_url,
					...(job?.html_url ? { url: job.html_url } : {}),
					...(step ? { step } : {}),
				};
			}),
		};
	} catch {
		return { failed, runId };
	}
}
