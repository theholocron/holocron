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
		...(input.taskStatuses === true ? { taskStatuses: true } : {}),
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
 * Whether the required checks of one commit are green, with no aggregate; the one place the rule lives. Pure. The newest
 * run of each name counts (`skipped`, `neutral` pass); `success` needs every required check, an unposted one or a
 * `cancelled` newest run is `pending`, a failed required check is `failure` at once, an empty list or an `incomplete`
 * read is `none` (no `pending`), `pending` names the required checks not yet green and not failed (absent when none), and only required checks decide (optional failures are listed with `required: false`).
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
	const failedIds = new Set(failed.map((row) => row.id));
	// Required rows not yet green and not failed, in the order of `expected` then `statuses`.
	const pending = rowsFor(input, settled)
		.filter((row) => row.state !== "success" && !failedIds.has(row.id))
		.map((row) => row.id);
	const names = pending.length > 0 ? { pending } : {};
	if (failed.length > 0) return { state: "failure", failing, ...names };
	return { state: pending.length === 0 ? "success" : "pending", failing, ...names };
}
