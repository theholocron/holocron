import { describe, expect, it, vi } from "vitest";

import { loadedWith } from "../../commands/migrate/migrate.testing.js";
import type { ResolvedHolocronConfig } from "../../config/index.js";
import { resolveRequiredChecks } from "./resolve-required-checks.js";

const DCO = "validate:dco / Run Developer Certificate of Origin";

const configWith = (over: Record<string, unknown> = {}): ResolvedHolocronConfig =>
	({
		...loadedWith({ source: "github" }).resolved,
		tasks: ["typecheck", { name: "test:unit", required: true }],
		...over,
	}) as unknown as ResolvedHolocronConfig;

const ruleset = (over: Record<string, unknown> = {}) => ({
	id: 9,
	name: "holocron-default-branch",
	enforcement: "active" as const,
	...over,
});
const detail = (requiredChecks: string[]) => ({
	name: "holocron-default-branch",
	enforcement: "active" as const,
	ruleTypes: [],
	requiredChecks,
});

describe("resolveRequiredChecks", () => {
	it("takes the live ruleset's contexts, a check by its id and a status as a status", async () => {
		const getRulesetDetail = vi.fn(async () => detail([DCO, "test:unit / Conclusion", "codecov/patch"]));
		const source = {
			listRulesets: vi.fn(async () => [ruleset({ id: 1, name: "other" }), ruleset()]),
			getRulesetDetail,
		};
		expect(await resolveRequiredChecks({ source, config: configWith() })).toEqual({
			required: { expected: ["validate:dco", "test:unit"], statuses: ["codecov/patch"] },
			from: "ruleset",
		});
		expect(getRulesetDetail).toHaveBeenCalledWith(9);
	});

	it("falls back to the config's list when the ruleset read throws, and says why", async () => {
		const source = {
			listRulesets: vi.fn(async () => {
				throw new Error("403 forbidden");
			}),
			getRulesetDetail: vi.fn(),
		};
		const result = await resolveRequiredChecks({ source, config: configWith() });
		expect(result.from).toBe("config");
		expect(result.why).toBe("could not read the ruleset: 403 forbidden");
		expect(result.required.expected).toContain("test:unit");
		expect(result.required.expected).toContain("validate:dco");
		expect(result.required.expected).not.toContain("typecheck");
	});

	it("falls back when the provider lacks either ruleset method", async () => {
		const none = await resolveRequiredChecks({ source: {}, config: configWith() });
		expect(none).toMatchObject({ from: "config", why: "the source provider cannot read rulesets" });
		const noDetail = await resolveRequiredChecks({
			source: { listRulesets: async () => [ruleset()] },
			config: configWith(),
		});
		expect(noDetail.why).toBe("the source provider cannot read rulesets");
	});

	it("falls back when there is no active default-branch ruleset", async () => {
		const getRulesetDetail = vi.fn();
		const missing = await resolveRequiredChecks({
			source: { listRulesets: async () => [ruleset({ name: "other" })], getRulesetDetail },
			config: configWith(),
		});
		expect(missing.why).toBe("no active ruleset holocron-default-branch");
		const off = await resolveRequiredChecks({
			source: { listRulesets: async () => [ruleset({ enforcement: "evaluate" })], getRulesetDetail },
			config: configWith(),
		});
		expect(off.from).toBe("config");
		expect(getRulesetDetail).not.toHaveBeenCalled();
	});

	it("falls back when the ruleset has no required-status-checks rule", async () => {
		const result = await resolveRequiredChecks({
			source: { listRulesets: async () => [ruleset()], getRulesetDetail: async () => detail([]) },
			config: configWith(),
		});
		expect(result).toMatchObject({ from: "config", why: "ruleset holocron-default-branch requires no checks" });
	});

	it("uses the extra required checks and the ci block of the config", async () => {
		const result = await resolveRequiredChecks({
			source: {},
			config: configWith({
				extraRequiredChecks: ["codecov/patch"],
				ci: { aggregate: "none" },
			}),
		});
		expect(result.required.statuses).toEqual(["codecov/patch"]);
	});

	it("uses the list the repo declares, whole", async () => {
		const result = await resolveRequiredChecks({
			source: {},
			config: configWith({ repo: { requiredChecks: ["build / Conclusion", "codecov/project"] } }),
		});
		expect(result.required).toEqual({ expected: ["build"], statuses: ["codecov/project"] });
	});
});
