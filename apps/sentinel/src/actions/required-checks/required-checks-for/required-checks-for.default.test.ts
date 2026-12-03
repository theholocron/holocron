import { describe, expect, it, vi } from "vitest";

const reads = vi.hoisted(() => ({
	readBaseRequirements: vi.fn(),
	readRulesetRequired: vi.fn(),
	readAggregatePoster: vi.fn(),
}));
vi.mock("../read-base-requirements/index.js", () => ({ readBaseRequirements: reads.readBaseRequirements }));
vi.mock("../read-ruleset-required/index.js", () => ({ readRulesetRequired: reads.readRulesetRequired }));
vi.mock("../../ci-aggregate/index.js", () => ({ readAggregatePoster: reads.readAggregatePoster }));

import { requiredChecksFor } from "./required-checks-for.js";

describe("requiredChecksFor with the default reads", () => {
	it("reads the base config, the ruleset and the head config through the real readers", async () => {
		const required = { expected: ["typecheck"], statuses: [] };
		reads.readBaseRequirements.mockResolvedValue({ ok: true, poster: "none", required });
		reads.readRulesetRequired.mockResolvedValue({ ok: true, required });
		reads.readAggregatePoster.mockResolvedValue({ poster: "none" });
		const client = { git: {}, rulesets: {} } as never;
		const out = await requiredChecksFor({ client, repo: "acme/demo", baseRef: "alpha", sha: "abc" });
		expect(out).toEqual({ status: "required", required, from: "ruleset" });
		expect(reads.readBaseRequirements).toHaveBeenCalledWith({
			client,
			repo: "acme/demo",
			baseRef: "alpha",
			now: undefined,
		});
		expect(reads.readRulesetRequired).toHaveBeenCalledWith({ client, repo: "acme/demo", now: undefined });
		expect(reads.readAggregatePoster).toHaveBeenCalledWith({
			client,
			repo: "acme/demo",
			sha: "abc",
			now: undefined,
		});
	});
});
