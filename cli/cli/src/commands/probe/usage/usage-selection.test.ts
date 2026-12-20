import { describe, expect, it } from "vitest";

import { usageSelection } from "./usage-selection.js";

describe("usageSelection", () => {
	it("turns a provider flag into its probe, with the options as words", () => {
		expect(usageSelection({ provider: "usage", vercel: true, since: "7d", json: true })).toEqual({
			probes: ["vercel"],
			args: ["--since", "7d", "--json"],
		});
	});

	it("passes no words when no option is given", () => {
		expect(usageSelection({ provider: "usage", vercel: true })).toEqual({ probes: ["vercel"], args: [] });
	});

	it("selects nothing without a flag, so `probe usage` lists", () => {
		expect(usageSelection({ provider: "usage" })).toEqual({ probes: [], args: [] });
		expect(usageSelection({ provider: "usage", vercel: false })).toEqual({ probes: [], args: [] });
	});

	it("leaves every other form alone", () => {
		expect(usageSelection({ provider: "vercel", probe: "token", vercel: true, json: true })).toEqual({
			probes: [],
			args: [],
		});
		expect(usageSelection({ provider: "usage", probe: "vercel", vercel: true })).toEqual({ probes: [], args: [] });
		expect(usageSelection({})).toEqual({ probes: [], args: [] });
	});
});
