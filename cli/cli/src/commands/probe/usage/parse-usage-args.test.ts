import { describe, expect, it } from "vitest";

import { parseUsageArgs } from "./parse-usage-args.js";

const NOW = new Date("2026-12-10T12:00:00Z");

describe("parseUsageArgs", () => {
	it("defaults to the last 30 days, ending now", () => {
		expect(parseUsageArgs([], NOW)).toEqual({
			range: { since: "2026-11-10T12:00:00.000Z", until: "2026-12-10T12:00:00.000Z" },
			json: false,
		});
	});

	it("reads --since as a number of days", () => {
		expect(parseUsageArgs(["--since", "7d"], NOW).range.since).toBe("2026-12-03T12:00:00.000Z");
	});

	it("reads --since as a date, and --json", () => {
		const parsed = parseUsageArgs(["--json", "--since", "2026-11-01"], NOW);
		expect(parsed.range.since).toBe("2026-11-01T00:00:00.000Z");
		expect(parsed.json).toBe(true);
	});

	it("refuses a --since that is neither a date nor days", () => {
		expect(() => parseUsageArgs(["--since", "last week"], NOW)).toThrow('not "last week"');
		expect(() => parseUsageArgs(["--since", "2026-13-45"], NOW)).toThrow("--since takes a date");
	});

	it("refuses a --since with no value", () => {
		expect(() => parseUsageArgs(["--since"], NOW)).toThrow("--since needs a value");
	});

	it("refuses a start that is not before now", () => {
		expect(() => parseUsageArgs(["--since", "0d"], NOW)).toThrow("before now");
		expect(() => parseUsageArgs(["--since", "2027-01-01"], NOW)).toThrow("before now");
	});

	it("refuses an unknown word", () => {
		expect(() => parseUsageArgs(["extra"], NOW)).toThrow('unknown option "extra"');
	});
});
