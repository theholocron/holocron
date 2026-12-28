import { describe, expect, it } from "vitest";

import type { FlagConfig } from "../../config/index.js";
import type { ProviderFlag } from "../../plugin/capabilities/index.js";
import { planFlagSync } from "./plan-flag-sync.js";

const ENVS = ["production", "preview", "development"];
const initial = { production: false, preview: true, development: true };
const declared = (over: Partial<FlagConfig> = {}): FlagConfig => ({
	key: "new-checkout",
	type: "boolean",
	description: "The rebuilt checkout",
	initial,
	...over,
});
const held = (over: Partial<ProviderFlag> = {}): ProviderFlag => ({
	key: "new-checkout",
	type: "boolean",
	values: [false, true],
	description: "The rebuilt checkout",
	current: { production: true, preview: false, development: false },
	archived: false,
	...over,
});
const plan = (d: FlagConfig[], h: ProviderFlag[]) => planFlagSync({ declared: d, held: h, environments: ENVS });

describe("planFlagSync", () => {
	it("creates a flag the provider lacks, with the starting values and a boolean's two values", () => {
		const [action] = plan([declared()], []);
		expect(action).toEqual({
			kind: "create",
			key: "new-checkout",
			flag: {
				key: "new-checkout",
				type: "boolean",
				values: [false, true],
				description: "The rebuilt checkout",
				initial,
			},
		});
	});

	it("leaves the description out of a create when none is declared", () => {
		const [action] = plan([declared({ description: undefined })], []);
		expect(action?.kind === "create" && action.flag).not.toHaveProperty("description");
	});

	it("refuses to create a flag with a starting value missing or for an environment the provider lacks", () => {
		const [missing] = plan([declared({ initial: { production: false } })], []);
		expect(missing).toMatchObject({
			kind: "fail",
			message: expect.stringContaining("no starting value for preview, development"),
		});
		const [unknown] = plan([declared({ initial: { ...initial, staging: true } })], []);
		expect(unknown).toMatchObject({ kind: "fail", message: expect.stringContaining("no environment staging") });
		const [both] = plan([declared({ initial: { staging: true } })], []);
		expect((both as { message: string }).message).toContain(";");
	});

	it("does nothing when the flag matches, whatever its current values are", () => {
		// the current values differ from `initial` on purpose: a dashboard switch is never a difference
		expect(plan([declared()], [held()])).toEqual([{ kind: "ok", key: "new-checkout" }]);
	});

	it("updates a description and nothing else", () => {
		const [action] = plan([declared({ description: "New words" })], [held()]);
		expect(action).toEqual({
			kind: "update",
			key: "new-checkout",
			change: { description: "New words" },
			summary: "description",
		});
	});

	it("keeps a description the config does not declare", () => {
		expect(plan([declared({ description: undefined })], [held({ description: "set in the dashboard" })])).toEqual([
			{ kind: "ok", key: "new-checkout" },
		]);
	});

	it("adds an allowed value, and removes one no environment serves", () => {
		const d = declared({ key: "hero", type: "string", values: ["a", "c"], initial: { production: "a" } });
		const h = held({
			key: "hero",
			type: "string",
			values: ["a", "b"],
			current: { production: "a", preview: "a", development: "a" },
		});
		const [action] = plan([d], [h]);
		expect(action).toEqual({
			kind: "update",
			key: "hero",
			change: { values: ["a", "c"] },
			summary: 'allow "c" and stop allowing "b"',
		});
	});

	it("only adds when nothing is removed, with the description in the same change", () => {
		const d = declared({
			key: "hero",
			type: "string",
			values: ["a", "b"],
			description: "x",
			initial: { production: "a" },
		});
		const h = held({ key: "hero", type: "string", values: ["a"], current: { production: "a" } });
		const [action] = plan([d], [h]);
		expect(action).toMatchObject({
			kind: "update",
			change: { description: "x", values: ["a", "b"] },
			summary: 'description; allow "b"',
		});
	});

	it("fails, changing nothing, when a removed value is being served, and names the environment", () => {
		const d = declared({ key: "hero", type: "string", values: ["a"], initial: { production: "a" } });
		const h = held({
			key: "hero",
			type: "string",
			values: ["a", "b"],
			current: { production: "a", preview: "b" },
		});
		const [action] = plan([d], [h]);
		expect(action).toMatchObject({ kind: "fail", message: expect.stringContaining('"b" (served in preview)') });
	});

	it("fails on a different type, and on an archived flag", () => {
		expect(
			plan([declared({ type: "string", values: ["a"], initial: { production: "a" } })], [held()])[0]
		).toMatchObject({
			kind: "fail",
			message: expect.stringContaining("holds it as a boolean"),
		});
		expect(plan([declared()], [held({ archived: true })])[0]).toMatchObject({
			kind: "fail",
			message: expect.stringContaining("archived"),
		});
	});

	it("reports a flag the config does not declare and never plans a change for it; an archived one is not reported", () => {
		const actions = plan(
			[declared()],
			[held(), held({ key: "old-banner" }), held({ key: "gone", archived: true })]
		);
		expect(actions).toEqual([
			{ kind: "ok", key: "new-checkout" },
			{
				kind: "info",
				key: "old-banner",
				message: "the provider holds it and the config does not declare it; left as it is",
			},
		]);
	});

	it("compares json values by content", () => {
		const d = declared({
			key: "cfg",
			type: "json",
			values: [{ b: 1, a: 2 }],
			initial: { production: { a: 2, b: 1 } },
		});
		const h = held({ key: "cfg", type: "json", values: [{ a: 2, b: 1 }], current: { production: { a: 2, b: 1 } } });
		expect(plan([d], [h])).toEqual([{ kind: "ok", key: "cfg" }]);
	});
});
