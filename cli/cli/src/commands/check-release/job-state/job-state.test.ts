import { describe, expect, it } from "vitest";

import { jobState } from "./job-state.js";

const jobs = (status: string, name = "release clients / Semantic release") => [{ id: 1, name, status }];

describe("jobState", () => {
	it.each(["queued", "in_progress", "waiting", "pending", "requested", "running", "blocked", "on_hold"])(
		"reads %s as active",
		(status) => {
			expect(jobState(jobs(status), "clients")).toBe("active");
		}
	);

	it("reads success", () => {
		expect(jobState(jobs("success"), "clients")).toBe("success");
	});

	it.each(["failure", "failed", "cancelled", "timed_out", "startup_failure", "action_required", "error"])(
		"reads %s as failed",
		(status) => {
			expect(jobState(jobs(status), "clients")).toBe("failed");
		}
	);

	it("reads a skipped or unknown status as none", () => {
		expect(jobState(jobs("skipped"), "clients")).toBe("none");
		expect(jobState(jobs("something-new"), "clients")).toBe("none");
	});

	it("finds the repo-wide line's job by its own name", () => {
		const list = [...jobs("failure"), ...jobs("success", "release / Semantic release")];
		expect(jobState(list, "repo")).toBe("success");
		expect(jobState(list, "clients")).toBe("failed");
	});

	it("is none with no job of that name, or no jobs at all", () => {
		expect(jobState(jobs("success"), "utils")).toBe("none");
		expect(jobState([], "clients")).toBe("none");
		expect(jobState(undefined, "clients")).toBe("none");
	});
});
