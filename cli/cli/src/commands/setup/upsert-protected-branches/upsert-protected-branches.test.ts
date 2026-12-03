import { describe, expect, it } from "vitest";

import { ProviderApiError } from "../../../plugin/index.js";
import { upsertProtectedBranches } from "./upsert-protected-branches.js";

const makeSource = (overrides: Record<string, unknown> = {}) => {
	const writes: Array<{ op: string; id?: number; payload: Record<string, unknown> }> = [];
	const source = {
		listRulesets: async () => [] as Array<{ id: number; name: string }>,
		createRuleset: async (payload: Record<string, unknown>) => void writes.push({ op: "create", payload }),
		updateRuleset: async (id: number, payload: Record<string, unknown>) =>
			void writes.push({ op: "update", id, payload }),
		...overrides,
	};
	return { source: source as never, writes };
};

describe("upsertProtectedBranches", () => {
	it("does nothing for no branch", async () => {
		expect(await upsertProtectedBranches(makeSource().source, false, [], [])).toEqual([]);
	});

	it("only says what it would do on a dry run, reading nothing", async () => {
		const { source, writes } = makeSource({
			listRulesets: async () => {
				throw new Error("unreachable");
			},
		});
		const results = await upsertProtectedBranches(source, true, ["alpha", "next"], []);
		expect(results.map((r) => [r.step, r.status])).toEqual([
			["upsert ruleset holocron-branch-alpha", "dry-run"],
			["upsert ruleset holocron-branch-next", "dry-run"],
		]);
		expect(writes).toEqual([]);
	});

	it("creates a missing ruleset and updates one found by name, listing the rulesets once", async () => {
		let lists = 0;
		const { source, writes } = makeSource({
			listRulesets: async () => {
				lists += 1;
				return [{ id: 9, name: "holocron-branch-next" }];
			},
		});
		const results = await upsertProtectedBranches(source, false, ["alpha", "next"], ["DCO"], { DCO: 5 });
		expect(results.map((r) => r.message)).toEqual(["created", "updated"]);
		expect(lists).toBe(1);
		expect(writes[0]).toMatchObject({ op: "create", payload: { name: "holocron-branch-alpha" } });
		expect(writes[1]).toMatchObject({ op: "update", id: 9, payload: { name: "holocron-branch-next" } });
		expect(JSON.stringify(writes[0]?.payload)).toContain('"integration_id":5');
	});

	it("skips on a 403 and fails on another error, one result per branch", async () => {
		const forbidden = makeSource({
			listRulesets: async () => {
				throw new ProviderApiError("Forbidden", 403);
			},
		});
		const skipped = await upsertProtectedBranches(forbidden.source, false, ["alpha"], []);
		expect(skipped[0]).toMatchObject({ status: "skip" });
		const broken = makeSource({
			createRuleset: async () => {
				throw new ProviderApiError("Server error", 500);
			},
		});
		const failed = await upsertProtectedBranches(broken.source, false, ["alpha", "next"], []);
		expect(failed.map((r) => r.status)).toEqual(["fail", "fail"]);
		expect(failed[0]?.message).toBe("Server error");
	});
});
