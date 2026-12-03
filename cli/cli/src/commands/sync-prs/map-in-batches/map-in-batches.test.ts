import { describe, expect, it } from "vitest";

import { mapInBatches } from "./map-in-batches.js";

describe("mapInBatches", () => {
	it("returns the results in order and never runs more than `size` at once", async () => {
		let running = 0;
		let peak = 0;
		const out = await mapInBatches([1, 2, 3, 4, 5], 2, async (n) => {
			running++;
			peak = Math.max(peak, running);
			await Promise.resolve();
			running--;
			return n * 2;
		});
		expect(out).toEqual([2, 4, 6, 8, 10]);
		expect(peak).toBe(2);
	});

	it("returns nothing for nothing", async () => {
		expect(await mapInBatches([], 4, async (n) => n)).toEqual([]);
	});
});
