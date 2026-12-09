import { describe, expect, it } from "vitest";

import { run } from "../evaluate-aggregate/evaluate-aggregate.fixtures.js";
import type { AggregateCheckRun } from "../evaluate-aggregate/index.js";
import { requiredChecksVerdict } from "./required-checks-verdict.js";
import type { RequiredChecksInput } from "./required-checks-verdict.type.js";

const T1 = "2026-11-22T10:01:00Z";
const T2 = "2026-11-22T10:02:00Z";

function verdict(checkRuns: AggregateCheckRun[], extra: Partial<RequiredChecksInput> = {}) {
	return requiredChecksVerdict({
		expected: ["typecheck", "test:unit"],
		statuses: [],
		checkRuns,
		commitStatuses: [],
		...extra,
	});
}

const green = [run("typecheck / Conclusion", "success", T1, 1), run("test:unit / Conclusion", "success", T1, 2)];

describe("requiredChecksVerdict", () => {
	it("is success when every required check is green", () => {
		expect(verdict(green)).toEqual({ state: "success", failing: [] });
	});

	it("is failure when a required check failed, naming it with its link", () => {
		const result = verdict([run("typecheck / Conclusion", "failure", T1, 1), green[1] as AggregateCheckRun]);
		expect(result).toEqual({
			state: "failure",
			failing: [{ name: "typecheck", url: "https://example.test/1", required: true }],
		});
	});

	it.each(["failure", "timed_out", "startup_failure", "action_required", "stale"])(
		"is failure for %s",
		(conclusion) => {
			expect(
				verdict([run("typecheck / Conclusion", conclusion, T1, 1), green[1] as AggregateCheckRun]).state
			).toBe("failure");
		}
	);

	it("is pending while a required check is still running", () => {
		const result = verdict([run("typecheck / Conclusion", null, T1, 1), green[1] as AggregateCheckRun]);
		expect(result).toEqual({ state: "pending", failing: [], pending: ["typecheck"] });
	});

	it("is pending, never success, while a required check has not posted", () => {
		expect(verdict([green[0] as AggregateCheckRun])).toEqual({
			state: "pending",
			failing: [],
			pending: ["test:unit"],
		});
		expect(verdict([])).toEqual({ state: "pending", failing: [], pending: ["typecheck", "test:unit"] });
	});

	it("is failure at once, without waiting for the check that has not posted", () => {
		expect(verdict([run("typecheck / Conclusion", "failure", T1, 1)]).state).toBe("failure");
	});

	it("is success when a re-run went green over an earlier failure", () => {
		const result = verdict([
			run("typecheck / Conclusion", "failure", T1, 1),
			run("typecheck / Conclusion", "success", T2, 3),
			green[1] as AggregateCheckRun,
		]);
		expect(result).toEqual({ state: "success", failing: [] });
	});

	it("is pending, not failure, when a re-run is still going over an earlier failure", () => {
		const result = verdict([
			run("typecheck / Conclusion", "failure", T1, 1),
			run("typecheck / Conclusion", null, T2, 3),
			green[1] as AggregateCheckRun,
		]);
		expect(result).toEqual({ state: "pending", failing: [], pending: ["typecheck"] });
	});

	it("is failure when a re-run failed over an earlier success", () => {
		const result = verdict([
			run("typecheck / Conclusion", "success", T1, 1),
			run("typecheck / Conclusion", "failure", T2, 3),
			green[1] as AggregateCheckRun,
		]);
		expect(result.state).toBe("failure");
	});

	it("is pending when the newest run is cancelled, where evaluateAggregate says failure", () => {
		const result = verdict([run("typecheck / Conclusion", "cancelled", T1, 1), green[1] as AggregateCheckRun]);
		expect(result).toEqual({ state: "pending", failing: [], pending: ["typecheck"] });
	});

	it("is success when a cancelled run was followed by a green one", () => {
		const result = verdict([
			run("typecheck / Conclusion", "cancelled", T1, 1),
			run("typecheck / Conclusion", "success", T2, 3),
			green[1] as AggregateCheckRun,
		]);
		expect(result.state).toBe("success");
	});

	it("counts skipped and neutral as passing", () => {
		const result = verdict([
			run("typecheck / Conclusion", "skipped", T1, 1),
			run("test:unit / Conclusion", "neutral", T1, 2),
		]);
		expect(result).toEqual({ state: "success", failing: [] });
	});

	it("is none, never success, for an empty required list", () => {
		expect(verdict(green, { expected: [], statuses: [] })).toEqual({ state: "none", failing: [] });
		expect(verdict(green, { expected: [], statuses: ["codecov/patch"] }).state).toBe("none");
	});

	it("is none, never success, for an incomplete read", () => {
		expect(verdict(green, { incomplete: "list truncated" })).toEqual({ state: "none", failing: [] });
	});

	it("does not let a failing optional check change the state, and lists it", () => {
		const result = verdict([...green, run("lint:language / Run alex", "failure", T1, 9)]);
		expect(result).toEqual({
			state: "success",
			failing: [{ name: "lint:language / Run alex", url: "https://example.test/9", required: false }],
		});
	});

	it("does not let a running optional check change the state", () => {
		expect(verdict([...green, run("lint:language / Run alex", null, T1, 9)])).toEqual({
			state: "success",
			failing: [],
		});
	});

	it("lists an optional failure after the required ones, and leaves a cancelled or passing optional run out", () => {
		const result = verdict([
			run("typecheck / Conclusion", "failure", T1, 1),
			green[1] as AggregateCheckRun,
			run("a / x", "failure", T1, 8),
			run("b / x", "cancelled", T1, 7),
			run("c / x", "success", T1, 6),
		]);
		expect(result.failing.map((f) => `${f.name}:${f.required}`)).toEqual(["typecheck:true", "a / x:false"]);
	});

	it("lists an optional failure even when the required list is unknown", () => {
		const result = verdict([run("a / x", "failure", T1, 8)], { expected: [] });
		expect(result).toEqual({
			state: "none",
			failing: [{ name: "a / x", url: "https://example.test/8", required: false }],
		});
	});

	it("reads an expected id as a prefix: a sibling run named `<id> / ...` is part of the task", () => {
		const result = verdict([
			run("typecheck / a", "success", T1, 1),
			run("typecheck / b", "failure", T1, 2),
			green[1] as AggregateCheckRun,
		]);
		expect(result).toEqual({
			state: "failure",
			failing: [{ name: "typecheck", url: "https://example.test/2", required: true }],
		});
	});

	it("is failure when one run of a task failed while a sibling is still going", () => {
		const result = verdict([
			run("typecheck / a", "failure", T1, 1),
			run("typecheck / b", null, T1, 2),
			green[1] as AggregateCheckRun,
		]);
		expect(result.state).toBe("failure");
	});

	it("does not match a name that only starts like the id", () => {
		const result = verdict([run("typecheck-extra / x", "failure", T1, 1), ...green]);
		expect(result.state).toBe("success");
		expect(result.failing).toHaveLength(1);
		expect(result.failing[0]?.required).toBe(false);
	});

	it("treats a completed run with no conclusion as a failure and omits an absent link", () => {
		const noLink = { ...run("a / x", "failure", T1, 5), url: null };
		const noConclusion = { ...run("b / x", null, T1, 6), status: "completed" };
		const result = verdict([...green, noLink, noConclusion]);
		expect(result.failing).toEqual([
			{ name: "a / x", required: false },
			{ name: "b / x", url: "https://example.test/6", required: false },
		]);
	});

	describe("the pending list", () => {
		it("is absent when every required check is green", () => {
			expect(verdict(green)).not.toHaveProperty("pending");
		});

		it("follows the order of expected, then statuses", () => {
			const result = verdict([], { statuses: ["codecov/patch"] });
			expect(result.pending).toEqual(["typecheck", "test:unit", "codecov/patch"]);
		});

		it("still lists the unfinished checks beside a failed one, never the failed one", () => {
			const result = verdict([run("typecheck / Conclusion", "failure", T1, 1)]);
			expect(result.state).toBe("failure");
			expect(result.pending).toEqual(["test:unit"]);
		});

		it("is absent for a verdict of none", () => {
			expect(verdict([], { expected: [] })).not.toHaveProperty("pending");
			expect(verdict([], { incomplete: "truncated" })).not.toHaveProperty("pending");
		});

		it("never lists an optional check, running or failed", () => {
			const result = verdict([...green, run("lint:language / Run alex", null, T1, 9)]);
			expect(result).not.toHaveProperty("pending");
			const other = verdict([green[0] as AggregateCheckRun, run("lint:language / Run alex", "failure", T1, 9)]);
			expect(other.pending).toEqual(["test:unit"]);
		});
	});

	describe("a required status context (Codecov style)", () => {
		const options = { statuses: ["codecov/patch"] };

		it("is pending while the commit status is pending or has not posted", () => {
			expect(
				verdict(green, {
					...options,
					commitStatuses: [{ context: "codecov/patch", state: "pending", url: null }],
				})
			).toEqual({ state: "pending", failing: [], pending: ["codecov/patch"] });
			expect(verdict(green, options).pending).toEqual(["codecov/patch"]);
		});

		it("is success when the commit status succeeded", () => {
			const commitStatuses = [{ context: "codecov/patch", state: "success", url: null }];
			expect(verdict(green, { ...options, commitStatuses })).toEqual({ state: "success", failing: [] });
		});

		it("is failure when the commit status failed, with its link", () => {
			const commitStatuses = [{ context: "codecov/patch", state: "failure", url: "https://example.test/s" }];
			expect(verdict(green, { ...options, commitStatuses })).toEqual({
				state: "failure",
				failing: [{ name: "codecov/patch", url: "https://example.test/s", required: true }],
			});
		});

		it("counts a task's commit status only with taskStatuses", () => {
			const commitStatuses = [{ context: "test:unit / Run vitest", state: "success", url: null }];
			const only = [green[0] as AggregateCheckRun];
			expect(verdict(only, { commitStatuses })).toMatchObject({ state: "pending", pending: ["test:unit"] });
			expect(verdict(only, { commitStatuses, taskStatuses: true }).state).toBe("success");
		});

		it("reads a check run named like the context", () => {
			expect(verdict([...green, run("codecov/patch", "success", T1, 5)], options).state).toBe("success");
			expect(verdict([...green, run("codecov/patch", null, T1, 5)], options).state).toBe("pending");
		});
	});
});
