import { describe, expect, it } from "vitest";

import { summarizeUsage } from "./summarize-usage.js";

describe("summarizeUsage", () => {
	it("adds charges up by service (dearest first), by day (oldest first) and in all", () => {
		const summary = summarizeUsage({
			currency: "USD",
			charges: [
				{ service: "A", day: "2026-12-02", cost: 0.1 },
				{ service: "B", day: "2026-12-01", cost: 0.7 },
				{ service: "A", day: "2026-12-01", cost: 0.2 },
			],
		});
		expect(summary).toEqual({
			total: 1,
			byService: [
				{ name: "B", cost: 0.7 },
				{ name: "A", cost: 0.3 },
			],
			byDay: [
				{ name: "2026-12-01", cost: 0.9 },
				{ name: "2026-12-02", cost: 0.1 },
			],
		});
	});

	it("orders services of equal cost by name, and is empty for no charges", () => {
		const tied = summarizeUsage({
			currency: "USD",
			charges: [
				{ service: "Z", day: "2026-12-01", cost: 1 },
				{ service: "M", day: "2026-12-01", cost: 1 },
			],
		});
		expect(tied.byService.map((t) => t.name)).toEqual(["M", "Z"]);
		expect(summarizeUsage({ currency: "USD", charges: [] })).toEqual({ total: 0, byService: [], byDay: [] });
	});
});
