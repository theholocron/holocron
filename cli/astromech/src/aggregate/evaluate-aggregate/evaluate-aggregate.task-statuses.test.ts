import { describe, expect, it } from "vitest";

import { run, T0, TIMEOUT } from "./evaluate-aggregate.fixtures.js";
import { evaluateAggregate } from "./evaluate-aggregate.js";
import type { AggregateCommitStatus } from "./evaluate-aggregate.type.js";

const CONTEXT = "typecheck / Run typecheck";
const T1 = "2026-11-22T10:01:00Z";

const status = (state: string, context = CONTEXT, n = 1): AggregateCommitStatus => ({
	context,
	state,
	url: `https://example.test/s/${n}`,
});

function verdict(over: {
	taskStatuses?: boolean;
	checkRuns?: ReturnType<typeof run>[];
	commitStatuses?: AggregateCommitStatus[];
	expected?: string[];
	expired?: boolean;
}) {
	return evaluateAggregate({
		expected: over.expected ?? ["typecheck"],
		statuses: [],
		checkRuns: over.checkRuns ?? [],
		commitStatuses: over.commitStatuses ?? [],
		now: over.expired === true ? T0 + TIMEOUT : T0 + 1,
		startedAt: T0,
		timeoutMs: TIMEOUT,
		...(over.taskStatuses === undefined ? {} : { taskStatuses: over.taskStatuses }),
	});
}

describe("evaluateAggregate with taskStatuses (a CircleCI cutover)", () => {
	it("passes on a success status for the task", () => {
		const out = verdict({ taskStatuses: true, commitStatuses: [status("success")] });
		expect(out.conclusion).toBe("success");
		expect(out.rows).toEqual([
			{
				id: "typecheck",
				kind: "check",
				state: "success",
				detail: "success (commit status)",
				url: "https://example.test/s/1",
			},
		]);
	});

	it("orders several statuses of one task by context, whatever order they arrive in, so the row it shows is stable", () => {
		// Newest first, as the API returns them; three contexts out of order, all failing.
		const commitStatuses = [
			status("failure", "typecheck / c", 3),
			status("failure", "typecheck / a", 1),
			status("failure", "typecheck / b", 2),
		];
		const out = verdict({ taskStatuses: true, commitStatuses });
		expect(out.conclusion).toBe("failure");
		expect(out.rows[0]?.url).toBe("https://example.test/s/1");

		const reversed = verdict({ taskStatuses: true, commitStatuses: [...commitStatuses].reverse() });
		expect(reversed.rows[0]?.url).toBe("https://example.test/s/1");
	});

	it("says in the summary that statuses are counted, and only then", () => {
		expect(verdict({ taskStatuses: true, commitStatuses: [status("success")] }).summary).toContain("Cutover:");
		expect(verdict({ commitStatuses: [status("success")] }).summary).not.toContain("Cutover:");
	});

	it.each(["failure", "error"])("fails on a %s status", (state) => {
		const out = verdict({ taskStatuses: true, commitStatuses: [status(state)] });
		expect(out.conclusion).toBe("failure");
		expect(out.rows[0]?.detail).toBe(`${state} (commit status)`);
	});

	it("is pending on a pending status, and a failure once the deadline passes", () => {
		const waiting = verdict({ taskStatuses: true, commitStatuses: [status("pending")] });
		expect(waiting.conclusion).toBe("pending");
		expect(waiting.rows[0]?.detail).toBe("still pending (commit status)");
		expect(verdict({ taskStatuses: true, commitStatuses: [status("pending")], expired: true }).conclusion).toBe(
			"failure"
		);
	});

	it("is missing when neither a run nor a status was posted", () => {
		const out = verdict({ taskStatuses: true });
		expect(out.conclusion).toBe("pending");
		expect(out.rows[0]?.state).toBe("missing");
		expect(verdict({ taskStatuses: true, expired: true }).conclusion).toBe("failure");
	});

	it("lets the newest status per context win (the API lists newest first)", () => {
		const green = verdict({
			taskStatuses: true,
			commitStatuses: [status("success", CONTEXT, 2), status("failure", CONTEXT, 1)],
		});
		expect(green.conclusion).toBe("success");
		const red = verdict({
			taskStatuses: true,
			commitStatuses: [status("failure", CONTEXT, 2), status("success", CONTEXT, 1)],
		});
		expect(red.conclusion).toBe("failure");
	});

	it("needs every context of the task, so one failing job fails the task", () => {
		const out = verdict({
			taskStatuses: true,
			commitStatuses: [status("success", "typecheck / a"), status("failure", "typecheck / b", 2)],
		});
		expect(out.conclusion).toBe("failure");
		expect(out.rows[0]?.url).toBe("https://example.test/s/2");
	});

	it("is one row per task: a passing run and a passing status do not count twice", () => {
		const out = verdict({
			taskStatuses: true,
			checkRuns: [run(CONTEXT, "success", T1, 1)],
			commitStatuses: [status("success")],
		});
		expect(out.conclusion).toBe("success");
		expect(out.rows).toHaveLength(1);
		expect(out.rows[0]?.detail).toBe("success");
	});

	it("fails when a completed run failed even though a status passed", () => {
		const out = verdict({
			taskStatuses: true,
			checkRuns: [run(CONTEXT, "failure", T1, 1)],
			commitStatuses: [status("success")],
		});
		expect(out.conclusion).toBe("failure");
	});

	it("fails when a status failed even though a run passed", () => {
		const out = verdict({
			taskStatuses: true,
			checkRuns: [run(CONTEXT, "success", T1, 1)],
			commitStatuses: [status("failure")],
		});
		expect(out.conclusion).toBe("failure");
	});

	it("lets a status replace a run that never finished or was cancelled", () => {
		for (const stuck of [run(CONTEXT, null, T1, 1), run(CONTEXT, "cancelled", T1, 1)]) {
			const out = verdict({ taskStatuses: true, checkRuns: [stuck], commitStatuses: [status("success")] });
			expect(out.conclusion).toBe("success");
		}
	});

	it("keeps waiting on a running run when there is no status", () => {
		const out = verdict({ taskStatuses: true, checkRuns: [run(CONTEXT, null, T1, 1)] });
		expect(out.conclusion).toBe("pending");
		expect(out.rows[0]?.detail).toBe("still running");
	});

	it("lets a status replace another job's run of the task that is still going", () => {
		const out = verdict({
			taskStatuses: true,
			checkRuns: [run(CONTEXT, "success", T1, 1), run("typecheck / other", null, T1, 2)],
			commitStatuses: [status("success")],
		});
		expect(out.conclusion).toBe("success");
	});

	it("ignores the statuses of another task and a context that only looks alike", () => {
		const out = verdict({
			taskStatuses: true,
			commitStatuses: [status("success", "test:unit / x"), status("success", "typecheck-extra / x")],
		});
		expect(out.rows[0]?.state).toBe("missing");
	});

	it("leaves the verdict unchanged when it is off, whatever statuses exist", () => {
		const off = verdict({ commitStatuses: [status("success")] });
		expect(off.conclusion).toBe("pending");
		expect(off.rows[0]?.detail).toBe("never posted");
		const explicit = verdict({ taskStatuses: false, commitStatuses: [status("success")] });
		expect(explicit).toEqual(off);
	});

	it("does not change a Codecov status context", () => {
		const out = evaluateAggregate({
			expected: ["typecheck"],
			statuses: ["codecov/patch"],
			checkRuns: [run(CONTEXT, "success", T1, 1)],
			commitStatuses: [status("success", "codecov/patch")],
			now: T0 + 1,
			startedAt: T0,
			timeoutMs: TIMEOUT,
			taskStatuses: true,
		});
		expect(out.conclusion).toBe("success");
		expect(out.rows.map((r) => r.id)).toEqual(["typecheck", "codecov/patch"]);
	});
});
