import { describe, expect, it } from "vitest";

import { chunkLines } from "./chunk-lines.js";

describe("chunkLines", () => {
	it("joins lines that fit into one message", () => {
		expect(chunkLines(["a", "b", "c"])).toEqual(["a\nb\nc"]);
	});

	it("starts a new message instead of splitting a line", () => {
		expect(chunkLines(["aaaa", "bbbb", "cc"], 9)).toEqual(["aaaa\nbbbb", "cc"]);
	});

	it("cuts a line longer than the limit and returns nothing for no lines", () => {
		expect(chunkLines(["x".repeat(12)], 5)).toEqual(["xxxxx"]);
		expect(chunkLines([])).toEqual([]);
	});

	it("keeps every chunk under 2000 characters for many package lines", () => {
		const lines = Array.from({ length: 300 }, (_, i) => `@theholocron/package-${i} 5.0.0-alpha.${i}`);
		const chunks = chunkLines(lines);
		expect(chunks.length).toBeGreaterThan(1);
		expect(chunks.every((c) => c.length <= 2000)).toBe(true);
		expect(chunks.join("\n").split("\n")).toEqual(lines);
	});
});
