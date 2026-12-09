import type { GitHubClient } from "@theholocron/github-client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const readAggregateChecks = vi.hoisted(() => vi.fn());
const postAggregate = vi.hoisted(() => vi.fn());
const readAggregatePoster = vi.hoisted(() => vi.fn());
vi.mock("../read-aggregate-checks/index.js", () => ({ readAggregateChecks }));
vi.mock("../read-aggregate-poster/index.js", () => ({ readAggregatePoster }));
vi.mock("@theholocron/astromech", async (importOriginal) => ({
	...(await importOriginal<typeof import("@theholocron/astromech")>()),
	postAggregate,
}));

import type { CiAggregateTrigger } from "../ci-aggregate.type.js";
import { runCiAggregate } from "./run-ci-aggregate.js";

// A repo in a CircleCI cutover (`ci.circleci.aggregateStatuses`): a task's commit status is that task's check.
const OPTED_IN = { ok: true, expected: ["test:unit"], statuses: ["codecov/patch"], taskStatuses: true };
const OPTED_OUT = { ok: true, expected: ["test:unit"], statuses: ["codecov/patch"] };

const client = {
	pulls: {
		getPullRequest: vi.fn(async () => ({
			number: 12,
			state: "open",
			head: { sha: "abc", ref: "feat/12" },
			base: { ref: "alpha" },
		})),
		listOpenByHead: vi.fn(async () => [{ number: 12, head: { sha: "abc" } }]),
	},
};

const run = (trigger: Partial<CiAggregateTrigger>) =>
	runCiAggregate({
		client: client as unknown as GitHubClient,
		env: { SENTINEL_CI_AGGREGATE: "shadow" },
		repo: "acme/demo",
		trigger: {
			kind: "status",
			pullRequests: [{ number: 12, baseRef: "alpha" }],
			branches: ["feat/12"],
			sha: "abc",
			...trigger,
		},
		now: 1_000,
		pullRequestCache: new Map(),
	});

beforeEach(() => {
	readAggregateChecks.mockReset();
	postAggregate.mockReset();
	postAggregate.mockResolvedValue({ action: "created", runId: 99, result: { conclusion: "pending" } });
	readAggregatePoster.mockReset();
	readAggregatePoster.mockResolvedValue({ poster: "actions" });
});

describe("runCiAggregate with a task's commit status", () => {
	it("computes the aggregate for a status named `<id> / ...` in a repo that opted in, and tells postAggregate", async () => {
		readAggregateChecks.mockResolvedValue(OPTED_IN);
		const out = await run({ name: "test:unit / Run vitest" });
		expect(out).toMatchObject({ status: "ok", posted: [{ number: 12 }] });
		expect(postAggregate).toHaveBeenCalledWith(expect.objectContaining({ taskStatuses: true }));
	});

	it("still drops a status that no task and no coverage context owns", async () => {
		readAggregateChecks.mockResolvedValue(OPTED_IN);
		const out = await run({ name: "other / x" });
		expect(out).toMatchObject({ status: "ok", posted: [], skipped: [{ number: 12 }] });
		expect(postAggregate).not.toHaveBeenCalled();
	});

	it("drops the same status for a repo that did not opt in, and passes no flag on a check run", async () => {
		readAggregateChecks.mockResolvedValue(OPTED_OUT);
		const out = await run({ name: "test:unit / Run vitest" });
		expect(out).toMatchObject({ status: "ok", posted: [], skipped: [{ number: 12 }] });
		expect(postAggregate).not.toHaveBeenCalled();
		const check = await run({ kind: "check_run", name: "test:unit / Conclusion" });
		expect(check).toMatchObject({ status: "ok", posted: [{ number: 12 }] });
		expect(postAggregate.mock.calls[0]?.[0]).not.toHaveProperty("taskStatuses");
	});

	it("does not take a finished check run's name as a status", async () => {
		readAggregateChecks.mockResolvedValue(OPTED_IN);
		const out = await run({ kind: "check_run", name: "test:unit / Conclusion" });
		expect(out).toMatchObject({ status: "ok", posted: [{ number: 12 }] });
	});
});
