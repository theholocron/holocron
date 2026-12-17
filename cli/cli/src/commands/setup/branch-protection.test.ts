import { describe, expect, it } from "vitest";

import { ProviderApiError } from "../../plugin/index.js";
import {
	branchRulesetName,
	buildClassicProtectionPayload,
	buildRulesetPayload,
	upsertBranchProtection,
} from "./branch-protection.js";

describe("buildRulesetPayload", () => {
	it("includes deletion and non_fast_forward rules always", () => {
		const payload = buildRulesetPayload([]);
		const rules = payload.rules as Array<{ type: string }>;
		expect(rules.some((r) => r.type === "deletion")).toBe(true);
		expect(rules.some((r) => r.type === "non_fast_forward")).toBe(true);
	});

	it("adds required_status_checks rule when checks are provided", () => {
		const payload = buildRulesetPayload(["DCO", "Lint / Conclusion"]);
		const rules = payload.rules as Array<{ type: string }>;
		expect(rules.some((r) => r.type === "required_status_checks")).toBe(true);
	});

	it("omits required_status_checks rule when no checks are provided", () => {
		const payload = buildRulesetPayload([]);
		const rules = payload.rules as Array<{ type: string }>;
		expect(rules.some((r) => r.type === "required_status_checks")).toBe(false);
	});

	it("disables require_extra_approval_for_unattributed_changes on the pull_request rule", () => {
		const payload = buildRulesetPayload([]);
		const rules = payload.rules as Array<{ type: string; parameters?: Record<string, unknown> }>;
		const pr = rules.find((r) => r.type === "pull_request");
		expect(pr?.parameters?.require_extra_approval_for_unattributed_changes).toBe(false);
		expect(pr?.parameters?.required_approving_review_count).toBe(0);
	});

	it("grants repository-admin bypass so automation can push to the default branch", () => {
		const payload = buildRulesetPayload([]);
		expect(payload.bypass_actors).toEqual([{ actor_id: 4, actor_type: "RepositoryRole", bypass_mode: "always" }]);
	});
});

describe("buildRulesetPayload pins", () => {
	const entries = (payload: Record<string, unknown>) =>
		(payload.rules as Array<{ type: string; parameters?: { required_status_checks?: unknown[] } }>).find(
			(r) => r.type === "required_status_checks"
		)?.parameters?.required_status_checks;

	it("writes no integration_id without a pin", () => {
		expect(entries(buildRulesetPayload(["DCO", "ci / Required checks"]))).toEqual([
			{ context: "DCO" },
			{ context: "ci / Required checks" },
		]);
	});

	it("writes integration_id on the pinned context only", () => {
		expect(entries(buildRulesetPayload(["DCO", "ci / Required checks"], { "ci / Required checks": 42 }))).toEqual([
			{ context: "DCO" },
			{ context: "ci / Required checks", integration_id: 42 },
		]);
	});

	it("hands the pins to a created and an updated ruleset", async () => {
		const sent: unknown[] = [];
		const source = {
			listRulesets: async () => [{ id: 1, name: "holocron-default-branch" }],
			createRuleset: async (p: unknown) => void sent.push(p),
			updateRuleset: async (_id: number, p: unknown) => void sent.push(p),
		};
		await upsertBranchProtection(source as never, false, ["a"], { a: 7 });
		await upsertBranchProtection({ ...source, listRulesets: async () => [] } as never, false, ["a"], { a: 7 });
		expect(sent.map((p) => entries(p as Record<string, unknown>))).toEqual([
			[{ context: "a", integration_id: 7 }],
			[{ context: "a", integration_id: 7 }],
		]);
	});
});

describe("buildClassicProtectionPayload", () => {
	it("sets required_status_checks when checks are provided", () => {
		const payload = buildClassicProtectionPayload(["DCO"]);
		expect(payload.required_status_checks).not.toBeNull();
	});

	it("sets required_status_checks to null when no checks are provided", () => {
		const payload = buildClassicProtectionPayload([]);
		expect(payload.required_status_checks).toBeNull();
	});
});

describe("upsertBranchProtection", () => {
	const makeSource = (overrides: Record<string, unknown> = {}) => ({
		listRulesets: async () => [],
		createRuleset: async () => {},
		updateRuleset: async () => {},
		getRepo: async () => ({ defaultBranch: "main" }),
		protectBranch: async () => {},
		...overrides,
	});

	it("returns dry-run without calling source when dryRun is true (line 67)", async () => {
		let called = false;
		const source = makeSource({
			listRulesets: async () => {
				called = true;
				return [];
			},
		});
		const result = await upsertBranchProtection(source as never, true, []);
		expect(called).toBe(false);
		expect(result.status).toBe("dry-run");
	});

	it("creates a new ruleset when none exists", async () => {
		const result = await upsertBranchProtection(makeSource() as never, false, []);
		expect(result.status).toBe("ok");
		expect(result.message).toBe("created");
	});

	it("updates an existing ruleset when found by name", async () => {
		const source = makeSource({
			listRulesets: async () => [{ id: 1, name: "holocron-default-branch" }],
		});
		const result = await upsertBranchProtection(source as never, false, []);
		expect(result.status).toBe("ok");
		expect(result.message).toBe("updated");
	});

	it("falls back to classic protection when rulesets return 403", async () => {
		const source = makeSource({
			listRulesets: async () => {
				throw new ProviderApiError("Forbidden", 403);
			},
		});
		const result = await upsertBranchProtection(source as never, false, []);
		expect(result.status).toBe("ok");
		expect(result.message).toContain("classic protection");
	});

	it("protects the listed branches too under classic protection", async () => {
		const protectedNames: string[] = [];
		const source = makeSource({
			listRulesets: async () => {
				throw new ProviderApiError("Forbidden", 403);
			},
			protectBranch: async (branch: string) => {
				protectedNames.push(branch);
			},
		});
		const result = await upsertBranchProtection(source as never, false, [], {}, ["alpha"]);
		expect(protectedNames).toEqual(["main", "alpha"]);
		expect(result.message).toBe("classic protection on main, alpha");
	});

	it("returns fail for non-403 ProviderApiError thrown by listRulesets", async () => {
		const source = makeSource({
			listRulesets: async () => {
				throw new ProviderApiError("Server error", 500);
			},
		});
		const result = await upsertBranchProtection(source as never, false, []);
		expect(result.status).toBe("fail");
		expect(result.message).toBe("Server error");
	});

	it("returns fail with String(err) when ruleset throws a non-Error value (line 85 false branch)", async () => {
		const source = makeSource({
			listRulesets: async () => {
				throw "raw string";
			},
		});
		const result = await upsertBranchProtection(source as never, false, []);
		expect(result.status).toBe("fail");
		expect(result.message).toBe("raw string");
	});

	it("skips when classic protection returns 403 (plan restriction)", async () => {
		const source = makeSource({
			listRulesets: async () => {
				throw new ProviderApiError("Forbidden", 403);
			},
			protectBranch: async () => {
				throw new ProviderApiError("Upgrade required", 403);
			},
		});
		const result = await upsertBranchProtection(source as never, false, []);
		expect(result.status).toBe("skip");
	});

	it("returns fail for non-403 error thrown by classic protection fallback", async () => {
		const source = makeSource({
			listRulesets: async () => {
				throw new ProviderApiError("Forbidden", 403);
			},
			protectBranch: async () => {
				throw new ProviderApiError("Network error", 500);
			},
		});
		const result = await upsertBranchProtection(source as never, false, []);
		expect(result.status).toBe("fail");
		expect(result.message).toBe("Network error");
	});

	it("returns fail with String(err) when classic protection throws a non-Error value (line 108 false branch)", async () => {
		const source = makeSource({
			listRulesets: async () => {
				throw new ProviderApiError("Forbidden", 403);
			},
			protectBranch: async () => {
				throw "raw string";
			},
		});
		const result = await upsertBranchProtection(source as never, false, []);
		expect(result.status).toBe("fail");
		expect(result.message).toBe("raw string");
	});
});

describe("buildRulesetPayload merge methods (#3348)", () => {
	const methods = (payload: Record<string, unknown>): unknown =>
		(payload.rules as Array<{ type: string; parameters?: Record<string, unknown> }>).find(
			(r) => r.type === "pull_request"
		)?.parameters?.allowed_merge_methods;

	it("allows squash only by default, on the default branch and a protected one", () => {
		expect(methods(buildRulesetPayload([]))).toEqual(["squash"]);
		expect(methods(buildRulesetPayload([], {}, "alpha"))).toEqual(["squash"]);
		expect(methods(buildRulesetPayload([], {}, undefined, {}))).toEqual(["squash"]);
	});

	it("writes the declared list on both", () => {
		const settings = { mergeMethods: ["squash", "rebase"] as Array<"squash" | "rebase"> };
		expect(methods(buildRulesetPayload([], {}, undefined, settings))).toEqual(["squash", "rebase"]);
		expect(methods(buildRulesetPayload([], {}, "alpha", settings))).toEqual(["squash", "rebase"]);
	});

	it("does not share the default list between payloads", () => {
		const first = methods(buildRulesetPayload([])) as string[];
		first.push("merge");
		expect(methods(buildRulesetPayload([]))).toEqual(["squash"]);
	});
});

describe("buildRulesetPayload for a protected branch", () => {
	it("is the default branch's ruleset aimed at the one branch under its own name", () => {
		const base = buildRulesetPayload(["DCO"], { DCO: 3 });
		const branch = buildRulesetPayload(["DCO"], { DCO: 3 }, "alpha");
		expect(branch).toEqual({
			...base,
			name: "holocron-branch-alpha",
			conditions: { ref_name: { include: ["refs/heads/alpha"], exclude: [] } },
		});
		expect(branchRulesetName("release/5")).toBe("holocron-branch-release/5");
	});
});

describe("buildRulesetPayload settings (repo.ruleset, #3293)", () => {
	// The payload as it was written before the settings existed plus squash-only merging (#3348), kept as literal text so the comparison is byte for byte.
	const BEFORE = (checks: boolean, branch?: string): string =>
		JSON.stringify({
			name: branch === undefined ? "holocron-default-branch" : `holocron-branch-${branch}`,
			target: "branch",
			enforcement: "active",
			bypass_actors: [{ actor_id: 4, actor_type: "RepositoryRole", bypass_mode: "always" }],
			conditions: {
				ref_name: { include: [branch === undefined ? "~DEFAULT_BRANCH" : `refs/heads/${branch}`], exclude: [] },
			},
			rules: [
				{ type: "deletion" },
				{ type: "non_fast_forward" },
				{
					type: "pull_request",
					parameters: {
						required_approving_review_count: 0,
						allowed_merge_methods: ["squash"],
						dismiss_stale_reviews_on_push: false,
						require_code_owner_review: false,
						require_last_push_approval: false,
						required_review_thread_resolution: true,
						require_extra_approval_for_unattributed_changes: false,
					},
				},
				...(checks
					? [
							{
								type: "required_status_checks",
								parameters: {
									required_status_checks: [{ context: "DCO" }, { context: "ci", integration_id: 9 }],
									strict_required_status_checks_policy: false,
								},
							},
						]
					: []),
			],
		});

	it("is byte for byte the old payload (squash only) with no settings, on the default branch and another", () => {
		expect(JSON.stringify(buildRulesetPayload([]))).toBe(BEFORE(false));
		expect(JSON.stringify(buildRulesetPayload([], {}, undefined, {}))).toBe(BEFORE(false));
		expect(JSON.stringify(buildRulesetPayload(["DCO", "ci"], { ci: 9 }))).toBe(BEFORE(true));
		expect(JSON.stringify(buildRulesetPayload(["DCO", "ci"], { ci: 9 }, "alpha", {}))).toBe(BEFORE(true, "alpha"));
	});

	it("writes every declared setting", () => {
		const payload = buildRulesetPayload(["DCO"], {}, undefined, {
			requireExtraApprovalForUnattributedChanges: true,
			dismissalRestriction: { enabled: false, allowedActors: [{ actorId: 7, actorType: "Team" }] },
			strictRequiredStatusChecks: true,
			dismissStaleReviewsOnPush: true,
			bypassActors: [
				{ actorId: 4, actorType: "RepositoryRole", bypassMode: "pull_request" },
				{ actorType: "OrganizationAdmin", bypassMode: "always" },
			],
		});
		const rules = payload.rules as Array<{ type: string; parameters: Record<string, unknown> }>;
		const pr = rules.find((r) => r.type === "pull_request")?.parameters;
		expect(pr?.require_extra_approval_for_unattributed_changes).toBe(true);
		expect(pr?.dismiss_stale_reviews_on_push).toBe(true);
		expect(pr?.dismissal_restriction).toEqual({
			enabled: false,
			allowed_actors: [{ actor_id: 7, actor_type: "Team" }],
		});
		expect(
			rules.find((r) => r.type === "required_status_checks")?.parameters.strict_required_status_checks_policy
		).toBe(true);
		expect(payload.bypass_actors).toEqual([
			{ actor_id: 4, actor_type: "RepositoryRole", bypass_mode: "pull_request" },
			{ actor_type: "OrganizationAdmin", bypass_mode: "always" },
		]);
	});

	it("an empty bypass list means no bypass", () => {
		expect(buildRulesetPayload([], {}, undefined, { bypassActors: [] }).bypass_actors).toEqual([]);
	});
});
