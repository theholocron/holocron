import { describe, expect, it } from "vitest";

import { COMMAND_LOG_SKIPPED, isCommandLogSkipped } from "./command-log-skipped.js";

describe("isCommandLogSkipped", () => {
	it.each(COMMAND_LOG_SKIPPED)("skips %s and what starts with it", (entry) => {
		expect(isCommandLogSkipped(entry)).toBe(true);
		expect(isCommandLogSkipped(`${entry} serve`)).toBe(true);
	});

	it("keeps the other commands, even one whose name starts with a skipped word", () => {
		expect(isCommandLogSkipped("sync specs")).toBe(false);
		expect(isCommandLogSkipped("develop")).toBe(false);
		expect(isCommandLogSkipped("start work")).toBe(false);
	});
});
