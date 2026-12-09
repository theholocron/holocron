import { newestCheckRuns } from "../newest-check-runs/index.js";
import { renderAggregate } from "../render-aggregate/index.js";
import type {
	AggregateCheckRun,
	AggregateCommitStatus,
	AggregateResult,
	AggregateRow,
	EvaluateAggregateInput,
} from "./evaluate-aggregate.type.js";

const PASSING = new Set(["success", "skipped", "neutral"]);

function passes(conclusion: string | null): boolean {
	return PASSING.has(conclusion ?? "");
}

function row(id: string, kind: AggregateRow["kind"], state: AggregateRow["state"], detail: string, url: string | null) {
	return { id, kind, state, detail, url } satisfies AggregateRow;
}

/**
 * The newest commit status of each context that belongs to task `id` (a context starting with `<id> / `), by context.
 * `commitStatuses` is newest first, so the first one seen for a context is the one that counts.
 */
function taskStatusesFor(id: string, commitStatuses: AggregateCommitStatus[]): AggregateCommitStatus[] {
	const newest = new Map<string, AggregateCommitStatus>();
	for (const status of commitStatuses) {
		if (status.context.startsWith(`${id} / `) && !newest.has(status.context)) newest.set(status.context, status);
	}
	return [...newest.values()].sort((a, b) => (a.context < b.context ? -1 : 1));
}

function checkRow(id: string, latest: AggregateCheckRun[], taskStatuses: AggregateCommitStatus[]): AggregateRow {
	const all = latest.filter((run) => run.name.startsWith(`${id} / `));
	// A status posted for the task (the CircleCI fallback) replaces a check run that never finished: a run still going or
	// cancelled is what an Actions outage leaves behind. A run that completed and failed still counts.
	const found =
		taskStatuses.length === 0
			? all
			: all.filter((run) => run.status === "completed" && run.conclusion !== "cancelled");
	const [first] = found;
	const [firstStatus] = taskStatuses;
	if (first === undefined && firstStatus === undefined) return row(id, "check", "missing", "never posted", null);
	const open = found.find((run) => run.status !== "completed");
	if (open !== undefined) return row(id, "check", "pending", "still running", open.url);
	const waiting = taskStatuses.find((status) => status.state === "pending");
	if (waiting !== undefined) return row(id, "check", "pending", "still pending (commit status)", waiting.url);
	const bad = found.find((run) => !passes(run.conclusion));
	if (bad !== undefined) return row(id, "check", "failure", bad.conclusion ?? "none", bad.url);
	const failed = taskStatuses.find((status) => status.state !== "success");
	if (failed !== undefined) return row(id, "check", "failure", `${failed.state} (commit status)`, failed.url);
	// Every run and status here passed, so a run's conclusion is not null.
	if (first !== undefined) return row(id, "check", "success", String(first.conclusion), first.url);
	return row(id, "check", "success", "success (commit status)", firstStatus?.url ?? null);
}

function statusRow(context: string, latest: AggregateCheckRun[], input: EvaluateAggregateInput): AggregateRow {
	// A coverage service posts a check run named like the context; a commit status is the fallback, so either counts.
	const run = latest.find((candidate) => candidate.name === context);
	if (run !== undefined) {
		if (run.status !== "completed") return row(context, "status", "pending", "still running", run.url);
		if (passes(run.conclusion)) return row(context, "status", "success", String(run.conclusion), run.url);
		return row(context, "status", "failure", run.conclusion ?? "none", run.url);
	}
	const posted = input.commitStatuses.find((status) => status.context === context);
	if (posted === undefined) return row(context, "status", "missing", "never posted", null);
	if (posted.state === "pending") return row(context, "status", "pending", "still pending", posted.url);
	if (posted.state === "success") return row(context, "status", "success", "success", posted.url);
	return row(context, "status", "failure", posted.state, posted.url);
}

/**
 * Decides the `ci` aggregate check for one commit from the state read from the API.
 *
 * Pure: no clock, no network, no GitHub types. It fails closed: `success` only when every expected id and every status
 * context is satisfied, so an empty `expected`, an `incomplete` read or an unreadable clock never yields `success`.
 * `pending` means a check is still running or has not posted and the deadline (`startedAt + timeoutMs`) has not passed;
 * at the deadline pending and missing rows become failures.
 *
 * With `taskStatuses` (a repo in a CircleCI cutover, `ci.circleci.aggregateStatuses`) an expected id is also satisfied
 * by commit statuses whose context starts with `<id> / `, the newest per context. The id stays one row, so a check run
 * and a status for one task never count twice: any pending or failing run or status holds the row back, and a status
 * replaces a run that never finished (still going, or cancelled). Without it nothing about statuses changes.
 */
export function evaluateAggregate(input: EvaluateAggregateInput): AggregateResult {
	const latest = newestCheckRuns(input.checkRuns);
	const raw = [
		...input.expected.map((id) =>
			checkRow(id, latest, input.taskStatuses === true ? taskStatusesFor(id, input.commitStatuses) : [])
		),
		...input.statuses.map((context) => statusRow(context, latest, input)),
	];
	// A deadline that cannot be computed counts as passed: waiting forever is not safe.
	const elapsed = input.now - input.startedAt;
	const expired = !(elapsed < input.timeoutMs);
	const rows = raw.map((r) => {
		if (!expired) return r;
		if (r.state === "pending") return { ...r, state: "failure" as const, detail: "timed out while still running" };
		if (r.state === "missing") return { ...r, state: "failure" as const };
		return r;
	});
	if (input.expected.length === 0) {
		rows.unshift(row("expected", "config", "failure", "no expected checks are configured", null));
	}
	if (input.incomplete !== undefined) {
		rows.unshift(row("checks", "config", "failure", `state not read in full: ${input.incomplete}`, null));
	}
	const settled = rows.every((r) => r.state === "success" || r.state === "failure");
	const conclusion = rows.every((r) => r.state === "success") ? "success" : settled ? "failure" : "pending";
	return { conclusion, rows, ...renderAggregate(rows, input.taskStatuses === true) };
}
