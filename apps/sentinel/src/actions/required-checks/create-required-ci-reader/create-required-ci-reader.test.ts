import type { GitHubCheckRun } from "@theholocron/github-client";
import { describe, expect, it, vi } from "vitest";

import type { RequiredChecksFor } from "../required-checks.type.js";
import { createRequiredCiReader } from "./create-required-ci-reader.js";

const run = (id: number, name: string, conclusion: string | null = "success") =>
	({
		id,
		name,
		status: conclusion === null ? "in_progress" : "completed",
		conclusion,
		started_at: "2026-11-30T10:00:00Z",
		html_url: `https://github.com/acme/demo/runs/${id}`,
		details_url: null,
		app: { slug: "github-actions" },
	}) as unknown as GitHubCheckRun;

const GATED: RequiredChecksFor = {
	status: "required",
	required: { expected: ["typecheck"], statuses: [] },
	from: "ruleset",
};

function setup(gate: RequiredChecksFor | Error) {
	const requiredFor = vi.fn(async () => {
		if (gate instanceof Error) throw gate;
		return gate;
	});
	const client = {
		checks: { listCheckRunsForRef: vi.fn() },
		statuses: { listCommitStatuses: vi.fn() },
	};
	const read = createRequiredCiReader({ client: client as never, repo: "acme/demo", now: 5, requiredFor });
	return { requiredFor, client, read };
}

describe("createRequiredCiReader", () => {
	it("reads CI as passing, failing or pending from the runs the feed already has, with no list of runs", async () => {
		const t = setup(GATED);
		expect(await t.read({ baseRef: "alpha", sha: "abc", checkRuns: [run(1, "typecheck / Conclusion")] })).toBe(
			"passing"
		);
		expect(
			await t.read({ baseRef: "alpha", sha: "abc", checkRuns: [run(1, "typecheck / Conclusion", "failure")] })
		).toBe("failing");
		expect(
			await t.read({ baseRef: "alpha", sha: "abc", checkRuns: [run(1, "typecheck / Conclusion", null)] })
		).toBe("pending");
		expect(await t.read({ baseRef: "alpha", sha: "abc", checkRuns: [] })).toBe("pending");
		expect(t.requiredFor).toHaveBeenCalledWith({
			client: t.client,
			repo: "acme/demo",
			baseRef: "alpha",
			sha: "abc",
			now: 5,
		});
		expect(t.client.checks.listCheckRunsForRef).not.toHaveBeenCalled();
	});

	it("is none for a list of nothing and leaves the feed's reading alone for a repo that keeps an aggregate", async () => {
		expect(
			await setup({ ...GATED, required: { expected: [], statuses: [] } }).read({
				baseRef: "alpha",
				sha: "abc",
				checkRuns: [],
			})
		).toBe("none");
		const skipped = setup({ status: "skipped", reason: "acme/demo posts an aggregate (actions)" });
		expect(await skipped.read({ baseRef: "alpha", sha: "abc", checkRuns: [] })).toBeUndefined();
	});

	it("leaves the feed's reading alone, and does not throw, when a read fails", async () => {
		const t = setup(new Error("boom"));
		expect(await t.read({ baseRef: "alpha", sha: "abc", checkRuns: [] })).toBeUndefined();
	});

	it("uses the real decision when given none", async () => {
		const read = createRequiredCiReader({ client: {} as never, repo: "acme/demo" });
		expect(await read({ baseRef: "alpha", sha: "abc", checkRuns: [] })).toBeUndefined();
	});
});
