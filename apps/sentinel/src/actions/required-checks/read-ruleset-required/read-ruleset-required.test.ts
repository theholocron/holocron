import { describe, expect, it, vi } from "vitest";

import { readRulesetRequired, RULESET_REQUIRED_TTL_MS } from "./read-ruleset-required.js";
import type { ReadRulesetRequiredInput } from "./read-ruleset-required.type.js";

const ruleset = (over: Record<string, unknown> = {}) => ({
	id: 9,
	name: "holocron-default-branch",
	enforcement: "active",
	...over,
});
const detail = (contexts: string[] | undefined) => ({
	...ruleset(),
	rules:
		contexts === undefined
			? [{ type: "pull_request" }]
			: [
					{ type: "pull_request" },
					{
						type: "required_status_checks",
						parameters: { required_status_checks: contexts.map((context) => ({ context })) },
					},
				],
});

function setup(over: Record<string, unknown> = {}) {
	const rulesets = {
		listRulesets: vi.fn(async () => [ruleset({ id: 1, name: "other" }), ruleset()]),
		getRuleset: vi.fn(async () => detail(["typecheck / Conclusion", "codecov/patch", "validate:dco / Run"])),
		...over,
	};
	const input = (extra: Partial<ReadRulesetRequiredInput> = {}): ReadRulesetRequiredInput => ({
		client: { rulesets } as never,
		repo: "acme/demo",
		cache: new Map(),
		...extra,
	});
	return { rulesets, input };
}

describe("readRulesetRequired", () => {
	it("takes the live ruleset's contexts, a check by its id and a status as a status", async () => {
		const t = setup();
		expect(await readRulesetRequired(t.input())).toEqual({
			ok: true,
			required: { expected: ["typecheck", "validate:dco"], statuses: ["codecov/patch"] },
		});
		expect(t.rulesets.getRuleset).toHaveBeenCalledWith("acme/demo", 9);
	});

	it("is a reason when the App is refused, and says what GitHub answered", async () => {
		const err = Object.assign(new Error("Resource not accessible by integration"), { details: '{"status":"403"}' });
		const t = setup({
			listRulesets: vi.fn(async () => {
				throw err;
			}),
		});
		const out = await readRulesetRequired(t.input());
		expect(out).toEqual({
			ok: false,
			why: 'could not read the ruleset: Resource not accessible by integration ({"status":"403"})',
		});
	});

	it("is a reason when there is no active default-branch ruleset", async () => {
		const missing = setup({ listRulesets: vi.fn(async () => [ruleset({ name: "other" })]) });
		expect(await readRulesetRequired(missing.input())).toEqual({
			ok: false,
			why: "no active ruleset holocron-default-branch",
		});
		const off = setup({ listRulesets: vi.fn(async () => [ruleset({ enforcement: "evaluate" })]) });
		expect((await readRulesetRequired(off.input())).ok).toBe(false);
		expect(off.rulesets.getRuleset).not.toHaveBeenCalled();
	});

	it("is a reason when the ruleset requires no checks, with or without the rule", async () => {
		for (const contexts of [undefined, []]) {
			const t = setup({ getRuleset: vi.fn(async () => detail(contexts)) });
			expect(await readRulesetRequired(t.input())).toEqual({
				ok: false,
				why: "ruleset holocron-default-branch requires no checks",
			});
		}
		const bad = setup({
			getRuleset: vi.fn(async () => ({
				...detail([]),
				rules: [{ type: "required_status_checks", parameters: { required_status_checks: "nope" } }],
			})),
		});
		expect((await readRulesetRequired(bad.input())).ok).toBe(false);
		const noParameters = setup({
			getRuleset: vi.fn(async () => ({ ...ruleset(), rules: [{ type: "required_status_checks" }] })),
		});
		expect((await readRulesetRequired(noParameters.input())).ok).toBe(false);
		const noRules = setup({ getRuleset: vi.fn(async () => ruleset()) });
		expect((await readRulesetRequired(noRules.input())).ok).toBe(false);
	});

	it("reads each repository once while the cache is fresh, a refusal included, and again after it expires", async () => {
		const t = setup();
		const cache = new Map();
		await readRulesetRequired(t.input({ cache, now: 1000 }));
		await readRulesetRequired(t.input({ cache, now: 1000 + RULESET_REQUIRED_TTL_MS - 1 }));
		expect(t.rulesets.listRulesets).toHaveBeenCalledTimes(1);
		await readRulesetRequired(t.input({ cache, now: 1000 + RULESET_REQUIRED_TTL_MS }));
		expect(t.rulesets.listRulesets).toHaveBeenCalledTimes(2);
		await readRulesetRequired(t.input({ cache, repo: "acme/other", now: 1000 }));
		expect(t.rulesets.listRulesets).toHaveBeenCalledTimes(3);
	});

	it("uses the process cache and Date.now when given neither", async () => {
		const t = setup();
		const input = { client: { rulesets: t.rulesets } as never, repo: "acme/process-cache" };
		await readRulesetRequired(input);
		await readRulesetRequired(input);
		expect(t.rulesets.listRulesets).toHaveBeenCalledTimes(1);
	});
});
