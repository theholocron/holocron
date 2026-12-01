import type { AggregateCheckRun, AggregateRow } from "../evaluate-aggregate/index.js";
import { evaluateAggregate } from "../evaluate-aggregate/index.js";
import { newestCheckRuns } from "../newest-check-runs/index.js";
import type {
	RequiredChecksFailure,
	RequiredChecksInput,
	RequiredChecksVerdict,
} from "./required-checks-verdict.type.js";

// No deadline: the verdict never turns a wait into a failure, the caller owns the timeout.
const NO_DEADLINE = { now: 0, startedAt: 0, timeoutMs: Number.POSITIVE_INFINITY };

const PASSING = ["success", "skipped", "neutral"];

function rowsFor(input: RequiredChecksInput, checkRuns: AggregateCheckRun[]): AggregateRow[] {
	return evaluateAggregate({
		expected: input.expected,
		statuses: input.statuses,
		checkRuns,
		commitStatuses: input.commitStatuses,
		...NO_DEADLINE,
	}).rows.filter((row) => row.kind !== "config");
}

function isBad(run: AggregateCheckRun): boolean {
	return run.status === "completed" && !PASSING.includes(run.conclusion ?? "") && run.conclusion !== "cancelled";
}

function failure(name: string, url: string | null, required: boolean): RequiredChecksFailure {
	return url === null ? { name, required } : { name, url, required };
}

/**
 * Decides whether the required checks of one commit are green, without the `ci / Required checks` aggregate.
 *
 * Pure: no clock, no network, no GitHub types. It is the one place the rule lives; callers pass it the runs and
 * statuses they read and the `{ expected, statuses }` list of the required checks. Matching and the newest-run rule
 * are {@link evaluateAggregate}'s and `newestCheckRuns()`'s, run with no deadline.
 *
 * - Only the newest run of each check name counts; `skipped` and `neutral` pass.
 * - `success` only when every required check is satisfied; one that has not posted is `pending`.
 * - `failure` as soon as a required check's newest run failed, even while a sibling run is still going.
 * - A re-run still going over an earlier failure is `pending`, and so is a `cancelled` newest run (which
 *   {@link evaluateAggregate} itself counts as a failure; its own behaviour is unchanged).
 * - An empty `expected` list or an `incomplete` read is `none` (unknown), never `success`.
 * - Only required checks decide. A failing optional check is listed in `failing` with `required: false`.
 */
export function requiredChecksVerdict(input: RequiredChecksInput): RequiredChecksVerdict {
	const newest = newestCheckRuns(input.checkRuns);
	const optional = newest
		// Matching is the aggregate's: a run that no required row reads (every row `missing`) is an optional check.
		.filter((run) => isBad(run) && rowsFor(input, [run]).every((row) => row.state === "missing"))
		.map((run) => failure(run.name, run.url, false));
	if (input.expected.length === 0 || input.incomplete !== undefined) return { state: "none", failing: optional };

	// A cancelled newest run was superseded, so it counts as a run that has not finished.
	const settled = newest.map((run) =>
		run.conclusion === "cancelled" ? { ...run, status: "in_progress", conclusion: null } : run
	);
	// The same read over the finished runs only: a row that fails there has a failed run whatever else is running.
	const failed = rowsFor(
		input,
		settled.filter((run) => run.status === "completed")
	).filter((row) => row.state === "failure");
	const failing = [...failed.map((row) => failure(row.id, row.url, true)), ...optional];
	if (failed.length > 0) return { state: "failure", failing };
	const green = rowsFor(input, settled).every((row) => row.state === "success");
	return { state: green ? "success" : "pending", failing };
}
