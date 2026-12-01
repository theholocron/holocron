import { describe, expect, it } from "vitest";

import type { SentinelEvent } from "../../../utils/webhook/index.js";
import { toRequiredChecksTrigger } from "./to-required-checks-trigger.js";

const leaf = (over: Partial<SentinelEvent> = {}): SentinelEvent => ({
	type: "check_run.leaf",
	repo: "acme/demo",
	installationId: 7,
	headSha: "abc",
	checkName: "typecheck / Conclusion",
	pullRequests: [{ number: 12, baseRef: "alpha" }],
	raw: {},
	...over,
});

describe("toRequiredChecksTrigger", () => {
	it("reads a finished check run with its commit, name and pull requests", () => {
		expect(toRequiredChecksTrigger(leaf())).toEqual({
			sha: "abc",
			name: "typecheck / Conclusion",
			pullRequests: [{ number: 12, baseRef: "alpha" }],
		});
	});

	it("is undefined for a run with no pull request (a fork's), no commit or no name", () => {
		expect(toRequiredChecksTrigger(leaf({ pullRequests: [] }))).toBeUndefined();
		expect(toRequiredChecksTrigger(leaf({ pullRequests: undefined }))).toBeUndefined();
		expect(toRequiredChecksTrigger(leaf({ headSha: undefined }))).toBeUndefined();
		expect(toRequiredChecksTrigger(leaf({ checkName: undefined }))).toBeUndefined();
	});

	it("is undefined for every other event", () => {
		for (const type of ["check_run.completed", "check_run.rerequested", "status", "pull_request.opened"] as const) {
			expect(toRequiredChecksTrigger(leaf({ type }))).toBeUndefined();
		}
	});
});
