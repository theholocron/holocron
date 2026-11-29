import { describe, expect, it } from "vitest";

import { declaredEnvironments } from "./declared-environments.js";

describe("declaredEnvironments", () => {
	it("is the fixed pair, with no protection, when nothing is declared", () => {
		expect(declaredEnvironments(undefined)).toEqual([{ name: "staging" }, { name: "production" }]);
		expect(declaredEnvironments([])).toEqual([{ name: "staging" }, { name: "production" }]);
	});

	it("adds a declared Environment with only the settings that were written", () => {
		expect(
			declaredEnvironments([
				{ name: "sentinel-production", reviewers: [{ type: "User", id: 1 }], preventSelfReview: false },
				{ name: "bare" },
			])
		).toEqual([
			{ name: "staging" },
			{ name: "production" },
			{ name: "sentinel-production", reviewers: [{ type: "User", id: 1 }], preventSelfReview: false },
			{ name: "bare" },
		]);
	});

	it("lets a declared Environment replace the fixed one of the same name, whatever the case", () => {
		expect(declaredEnvironments([{ name: "Production", waitTimer: 10 }])).toEqual([
			{ name: "staging" },
			{ name: "Production", waitTimer: 10 },
		]);
	});
});
