import { describe, expect, it } from "vitest";

import { viewSteps } from "./view-steps.js";

const views = {
	blocked: {
		name: "Blocked",
		filter: "is:issue is:blocked",
		icon: "alert",
		color: "red",
		visibility: "private" as const,
	},
	bare: { name: "Bare", filter: "is:issue" },
};

describe("viewSteps", () => {
	it("makes no step without views", () => {
		expect(viewSteps(undefined, { owner: "o", name: "r" })).toEqual([]);
	});

	it("gives each view a skipped step with its settings and the search link", () => {
		const steps = viewSteps(views, { owner: "o", name: "r" });
		expect(steps.map((s) => [s.step, s.status])).toEqual([
			["issue view Blocked", "skip"],
			["issue view Bare", "skip"],
		]);
		expect(steps[0]!.message).toBe(
			"GitHub has no API for saved views; save it by hand (icon alert, color red, private): https://github.com/o/r/issues?q=is%3Aissue%20is%3Ablocked"
		);
		expect(steps[1]!.message).toContain("by hand: https://github.com/o/r/issues?q=is%3Aissue");
	});

	it("prints the filter when the repository is not known", () => {
		expect(viewSteps(views, undefined)[1]!.message).toContain("filter: is:issue");
	});
});
