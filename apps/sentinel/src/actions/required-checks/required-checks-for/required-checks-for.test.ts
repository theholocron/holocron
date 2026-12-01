import { describe, expect, it, vi } from "vitest";

import type { ReadAggregatePosterResult } from "../../ci-aggregate/index.js";
import type { ReadBaseRequirementsResult } from "../read-base-requirements/index.js";
import type { ReadRulesetRequiredResult } from "../read-ruleset-required/index.js";
import { requiredChecksFor } from "./required-checks-for.js";

const CONFIG_LIST = { expected: ["validate:dco", "typecheck"], statuses: [] };
const RULESET_LIST = { expected: ["typecheck", "test:unit"], statuses: ["codecov/patch"] };

function setup(
	over: {
		base?: ReadBaseRequirementsResult;
		ruleset?: ReadRulesetRequiredResult;
		poster?: ReadAggregatePosterResult;
	} = {}
) {
	const readBase = vi.fn(
		async () => over.base ?? ({ ok: true, poster: "none", required: CONFIG_LIST } as ReadBaseRequirementsResult)
	);
	const readRuleset = vi.fn(
		async () => over.ruleset ?? ({ ok: true, required: RULESET_LIST } as ReadRulesetRequiredResult)
	);
	const readPoster = vi.fn(async () => over.poster ?? ({ poster: "none" } as ReadAggregatePosterResult));
	const go = (extra: { name?: string } = {}) =>
		requiredChecksFor({
			client: {} as never,
			repo: "acme/demo",
			baseRef: "alpha",
			sha: "abcdef0123",
			now: 5,
			readBase,
			readRuleset,
			readPoster,
			...extra,
		});
	return { readBase, readRuleset, readPoster, go };
}

describe("requiredChecksFor", () => {
	it("is the live ruleset's list for a repo with no aggregate, read at the base and the head", async () => {
		const t = setup();
		expect(await t.go()).toEqual({ status: "required", required: RULESET_LIST, from: "ruleset" });
		expect(t.readBase).toHaveBeenCalledWith(
			expect.objectContaining({ repo: "acme/demo", baseRef: "alpha", now: 5 })
		);
		expect(t.readPoster).toHaveBeenCalledWith(expect.objectContaining({ repo: "acme/demo", sha: "abcdef0123" }));
	});

	it("falls back to the config's list at the base when the ruleset cannot be read, and says why", async () => {
		const t = setup({ ruleset: { ok: false, why: "could not read the ruleset: 403" } });
		expect(await t.go()).toEqual({
			status: "required",
			required: CONFIG_LIST,
			from: "config",
			why: "could not read the ruleset: 403",
		});
	});

	it("does nothing for a repo that has an aggregate, without reading the ruleset or the head", async () => {
		for (const poster of ["actions", "sentinel"] as const) {
			const t = setup({ base: { ok: true, poster, required: CONFIG_LIST } });
			expect(await t.go()).toEqual({ status: "skipped", reason: `acme/demo posts an aggregate (${poster})` });
			expect(t.readRuleset).not.toHaveBeenCalled();
			expect(t.readPoster).not.toHaveBeenCalled();
		}
	});

	it("does nothing, and says the config is unreadable, when the base config cannot be read", async () => {
		const t = setup({ base: { ok: false, reason: "acme/demo@alpha has no usable holocron config (no-config)" } });
		expect(await t.go()).toEqual({
			status: "skipped",
			reason: "acme/demo@alpha has no usable holocron config (no-config)",
			unreadable: true,
		});
		expect(t.readRuleset).not.toHaveBeenCalled();
	});

	it("does nothing, and says the config is unreadable, when the head config cannot be read: it never assumes actions", async () => {
		const reason = "acme/demo@abcdef0123 has no usable holocron config (load-error)";
		const t = setup({ poster: { poster: "actions", reason } });
		expect(await t.go()).toEqual({ status: "skipped", reason, unreadable: true });
	});

	it("does nothing when the head says it has an aggregate, even if the base says none", async () => {
		const t = setup({ poster: { poster: "sentinel" } });
		expect(await t.go()).toEqual({ status: "skipped", reason: "abcdef0 declares an aggregate (sentinel)" });
	});

	it("does nothing when no required check is known: an unknown list is never green", async () => {
		const t = setup({
			base: { ok: true, poster: "none", required: { expected: [], statuses: [] } },
			ruleset: { ok: false, why: "no active ruleset" },
		});
		expect(await t.go()).toEqual({ status: "skipped", reason: "no required checks are known for acme/demo" });
		expect(t.readPoster).not.toHaveBeenCalled();
	});

	it("ends before the head is read when the finished check is not a required one", async () => {
		const t = setup();
		expect(await t.go({ name: "lint:markdown / Run markdownlint" })).toEqual({
			status: "skipped",
			reason: "lint:markdown / Run markdownlint is not a required check",
		});
		expect(t.readPoster).not.toHaveBeenCalled();
		expect((await t.go({ name: "typecheck / Conclusion" })).status).toBe("required");
	});
});
