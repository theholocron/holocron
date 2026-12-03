import { describe, expect, it } from "vitest";

import { declaredEnvironments } from "./declared-environments.js";

describe("declaredEnvironments", () => {
	it("is empty when nothing is declared: setup makes no Environment of its own", () => {
		expect(declaredEnvironments(undefined)).toEqual([]);
		expect(declaredEnvironments([])).toEqual([]);
	});

	it("is each declared Environment, with only the settings that were written", () => {
		expect(
			declaredEnvironments([
				{ name: "sentinel-production", reviewers: [{ type: "User", id: 1 }], preventSelfReview: false },
				{ name: "waits", waitTimer: 10 },
				{ name: "bare" },
			])
		).toEqual([
			{ name: "sentinel-production", reviewers: [{ type: "User", id: 1 }], preventSelfReview: false },
			{ name: "waits", waitTimer: 10 },
			{ name: "bare" },
		]);
	});
});
