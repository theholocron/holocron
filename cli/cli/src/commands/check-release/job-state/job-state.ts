import type { CiJob } from "../../../plugin/index.js";

/** What the release run's job for one line is doing. */
export type JobState =
	/** Queued, running or waiting (for an approval, a concurrency slot). */
	| "active"
	/** Finished green. */
	| "success"
	/** Finished red, cancelled or timed out. */
	| "failed"
	/** No such job, it was skipped, or the provider says something this does not know. */
	| "none";

const ACTIVE = new Set(["queued", "in_progress", "waiting", "pending", "requested", "running", "blocked", "on_hold"]);
const FAILED = new Set(["failure", "failed", "cancelled", "timed_out", "startup_failure", "action_required", "error"]);

/**
 * The state of the release job of one line among a run's jobs. The reusable's job is `Semantic release`, called from a
 * caller job named `release <group>` (the repo-wide line's is `release`), so a job's name is
 * `release <group> / Semantic release`.
 */
export function jobState(jobs: readonly CiJob[] | undefined, lineId: string): JobState {
	const name = lineId === "repo" ? "release / Semantic release" : `release ${lineId} / Semantic release`;
	const job = jobs?.find((candidate) => candidate.name === name);
	if (!job) return "none";
	if (ACTIVE.has(job.status)) return "active";
	if (job.status === "success") return "success";
	return FAILED.has(job.status) ? "failed" : "none";
}
