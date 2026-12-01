import { describe, expect, it, vi } from "vitest";

import type { RequiredChecksFor, RequiredChecksTrigger } from "../required-checks.type.js";
import { runRequiredChecks } from "./run-required-checks.js";

const ENV = { SENTINEL_REPO: "acme/holocron" };
const GATED: RequiredChecksFor = {
	status: "required",
	required: { expected: ["typecheck", "test:unit"], statuses: [] },
	from: "ruleset",
};
const trigger = (over: Partial<RequiredChecksTrigger> = {}): RequiredChecksTrigger => ({
	sha: "abc",
	name: "typecheck / Conclusion",
	pullRequests: [{ number: 12, baseRef: "alpha" }],
	...over,
});
const run = (id: number, name: string, conclusion: string | null = "success", started = "2026-11-30T10:00:00Z") => ({
	id,
	name,
	status: conclusion === null ? "in_progress" : "completed",
	conclusion,
	started_at: started,
	html_url: `https://github.com/acme/demo/runs/${id}`,
	details_url: null,
	app: { slug: "github-actions" },
});

function setup(
	over: {
		runs?: unknown[];
		pr?: Record<string, unknown>;
		gate?: RequiredChecksFor | ((n: number) => RequiredChecksFor);
		listError?: Error;
		statuses?: unknown[];
	} = {}
) {
	const getPullRequest = vi.fn(async (_repo: string, number: number) => ({
		number,
		state: "open",
		head: { sha: "abc" },
		base: { ref: "alpha" },
		...over.pr,
	}));
	const listCheckRunsForRef = vi.fn(async () => {
		if (over.listError) throw over.listError;
		return over.runs ?? [run(1, "typecheck / Conclusion"), run(2, "test:unit / Conclusion")];
	});
	const listCommitStatuses = vi.fn(async () => over.statuses ?? []);
	const client = {
		pulls: { getPullRequest },
		checks: { listCheckRunsForRef },
		statuses: { listCommitStatuses },
	};
	const requiredFor = vi.fn(async (input: { baseRef: string }) => {
		const gate = over.gate ?? GATED;
		return typeof gate === "function" ? gate(input.baseRef === "alpha" ? 12 : 0) : gate;
	});
	const go = (t: RequiredChecksTrigger = trigger(), env: { SENTINEL_REPO?: string } = ENV) =>
		runRequiredChecks({
			client: client as never,
			env,
			repo: "acme/demo",
			trigger: t,
			now: 5,
			pullRequestCache: new Map(),
			requiredFor,
		});
	return { client, requiredFor, go };
}

describe("runRequiredChecks", () => {
	it("is a success verdict when every required check's newest run passed, reading one list of runs", async () => {
		const t = setup();
		expect(await t.go()).toEqual({
			status: "ok",
			pulls: [{ number: 12, sha: "abc", state: "success", from: "ruleset", failing: [] }],
			skipped: [],
		});
		expect(t.client.checks.listCheckRunsForRef).toHaveBeenCalledTimes(1);
		expect(t.client.statuses.listCommitStatuses).not.toHaveBeenCalled();
		expect(t.requiredFor).toHaveBeenCalledWith({
			client: t.client,
			repo: "acme/demo",
			baseRef: "alpha",
			sha: "abc",
			name: "typecheck / Conclusion",
			now: 5,
		});
		// The payload named the base branch, so the pull request is read once, after the gate.
		expect(t.client.pulls.getPullRequest).toHaveBeenCalledTimes(1);
	});

	it("is a failure verdict naming the failing required check, even while a sibling still runs", async () => {
		const t = setup({
			runs: [
				run(1, "typecheck / Conclusion", "failure"),
				run(2, "test:unit / Conclusion", null),
				run(3, "lint / x", "failure"),
			],
		});
		expect(await t.go()).toMatchObject({
			status: "ok",
			pulls: [{ state: "failure", failing: ["typecheck"] }],
		});
	});

	it("is pending while a required check runs, has not posted, or its newest run was cancelled", async () => {
		for (const runs of [
			[run(1, "typecheck / Conclusion"), run(2, "test:unit / Conclusion", null)],
			[run(1, "typecheck / Conclusion")],
			[
				run(1, "typecheck / Conclusion"),
				run(2, "test:unit / Conclusion"),
				run(3, "test:unit / Conclusion", "cancelled", "2026-11-30T11:00:00Z"),
			],
		]) {
			expect(await setup({ runs }).go()).toMatchObject({ status: "ok", pulls: [{ state: "pending" }] });
		}
	});

	it("reads the commit's statuses only when the list names one, and a failing status fails the verdict", async () => {
		const t = setup({
			gate: {
				status: "required",
				required: { expected: ["typecheck"], statuses: ["codecov/patch"] },
				from: "config",
				why: "403",
			},
			runs: [run(1, "typecheck / Conclusion")],
			statuses: [{ context: "codecov/patch", state: "failure", target_url: null }],
		});
		expect(await t.go()).toMatchObject({
			status: "ok",
			pulls: [{ state: "failure", from: "config", why: "403", failing: ["codecov/patch"] }],
		});
		expect(t.client.statuses.listCommitStatuses).toHaveBeenCalledTimes(1);
	});

	it("is none, and does nothing more than say so, for an empty list", async () => {
		const t = setup({ gate: { status: "required", required: { expected: [], statuses: [] }, from: "config" } });
		expect(await t.go()).toMatchObject({ status: "ok", pulls: [{ state: "none" }] });
	});

	it("is skipped, reading nothing, when SENTINEL_REPO is not set", async () => {
		const t = setup();
		expect(await t.go(trigger(), {})).toEqual({ status: "skipped", reason: "SENTINEL_REPO is not set" });
		expect(t.requiredFor).not.toHaveBeenCalled();
	});

	it("is skipped with the reason, reading no pull request and no run, for a check that is not required or a repo with an aggregate", async () => {
		const t = setup({ gate: { status: "skipped", reason: "lint / x is not a required check" } });
		expect(await t.go()).toEqual({ status: "skipped", reason: "#12: lint / x is not a required check" });
		expect(t.client.pulls.getPullRequest).not.toHaveBeenCalled();
		expect(t.client.checks.listCheckRunsForRef).not.toHaveBeenCalled();
	});

	it("is skipped and unreadable, so the handler logs it, when a config cannot be read", async () => {
		const t = setup({
			gate: {
				status: "skipped",
				reason: "acme/demo@abc has no usable holocron config (no-config)",
				unreadable: true,
			},
		});
		expect(await t.go()).toEqual({
			status: "skipped",
			reason: "#12: acme/demo@abc has no usable holocron config (no-config)",
			unreadable: true,
		});
	});

	it("reads the pull request first when the payload names no base branch, and stops for one with none", async () => {
		const t = setup();
		expect(await t.go(trigger({ pullRequests: [{ number: 12 }] }))).toMatchObject({ status: "ok" });
		expect(t.requiredFor).toHaveBeenCalledWith(expect.objectContaining({ baseRef: "alpha" }));
		expect(t.client.pulls.getPullRequest).toHaveBeenCalledTimes(1);
		const none = setup({ pr: { base: undefined } });
		expect(await none.go(trigger({ pullRequests: [{ number: 12 }] }))).toEqual({
			status: "skipped",
			reason: "#12: the pull request names no base branch",
		});
	});

	it("leaves a closed pull request and a commit that is no longer the head alone", async () => {
		expect(await setup({ pr: { state: "closed" } }).go()).toEqual({ status: "skipped", reason: "#12: closed" });
		const stale = setup({ pr: { head: { sha: "newer" } } });
		expect(await stale.go()).toEqual({ status: "skipped", reason: "#12: not the head commit any more" });
		expect(stale.client.checks.listCheckRunsForRef).not.toHaveBeenCalled();
	});

	it("judges each pull request of a commit, and a failed read is the result's fail, naming it", async () => {
		const two = trigger({
			pullRequests: [
				{ number: 12, baseRef: "alpha" },
				{ number: 13, baseRef: "alpha" },
			],
		});
		const ok = await setup().go(two);
		expect(ok).toMatchObject({ status: "ok", pulls: [{ number: 12 }, { number: 13 }] });
		const failed = await setup({ listError: Object.assign(new Error("boom"), { details: "rate" }) }).go();
		expect(failed).toEqual({ status: "fail", reason: "#12: boom (rate)" });
	});

	it("keeps a skipped pull request beside a judged one", async () => {
		const two = trigger({
			pullRequests: [
				{ number: 12, baseRef: "alpha" },
				{ number: 13, baseRef: "alpha" },
			],
		});
		const t = setup();
		t.client.pulls.getPullRequest.mockImplementation(async (_repo: string, number: number) => ({
			number,
			state: number === 13 ? "closed" : "open",
			head: { sha: "abc" },
			base: { ref: "alpha" },
		}));
		expect(await t.go(two)).toMatchObject({
			status: "ok",
			pulls: [{ number: 12 }],
			skipped: [{ number: 13, reason: "closed" }],
		});
	});

	it("uses the real decision, the process cache and the clock when given none", async () => {
		const t = setup();
		const out = await runRequiredChecks({
			client: t.client as never,
			env: ENV,
			repo: "acme/demo",
			trigger: trigger(),
		});
		expect(out.status).toBe("fail");
	});
});
