import { describe, expect, it } from "vitest";

import { readAllPages } from "./paginate.js";

const items = (from: number, n: number) => Array.from({ length: n }, (_, i) => from + i);

describe("readAllPages", () => {
	it("stops on a short page", async () => {
		const queries: string[] = [];
		const pages = [items(0, 100), items(100, 5)];
		const result = await readAllPages<number>((q) => {
			queries.push(q);
			return Promise.resolve({ items: pages.shift() ?? [] });
		});
		expect(result).toHaveLength(105);
		expect(queries).toEqual(["per_page=100&page=1", "per_page=100&page=2"]);
	});

	it("stops at the reported total without asking for an empty page", async () => {
		let calls = 0;
		const result = await readAllPages<number>(() => {
			calls += 1;
			return Promise.resolve({ items: items(0, 100), total: 100 });
		});
		expect(result).toHaveLength(100);
		expect(calls).toBe(1);
	});

	it("stops at the page cap when a response never ends", async () => {
		let calls = 0;
		await readAllPages<number>(() => {
			calls += 1;
			return Promise.resolve({ items: items(0, 100) });
		});
		expect(calls).toBe(100);
	});
});
