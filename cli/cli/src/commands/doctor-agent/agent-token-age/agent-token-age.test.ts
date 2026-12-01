import { describe, expect, it } from "vitest";

import { agentTokenAgeRow } from "./agent-token-age.js";

const NOW = new Date("2026-12-01T12:00:00Z");
const daysAgo = (days: number): Date => new Date(NOW.getTime() - days * 86_400_000);

describe("agentTokenAgeRow", () => {
	it("passes a token under the warning age and says the age is the file's", () => {
		const row = agentTokenAgeRow(daysAgo(10), NOW);
		expect(row).toMatchObject({ id: "agent-token-age", status: "ok", problems: [] });
		expect(row.detail).toBe("10 days old (from the file's modified time, 2026-11-21); rotate after 90");
	});

	it("still passes on day 76, which has the full 14 days left", () => {
		expect(agentTokenAgeRow(daysAgo(76), NOW).status).toBe("ok");
	});

	it("fails from day 77, when fewer than 14 days are left, and says how many", () => {
		const row = agentTokenAgeRow(daysAgo(77), NOW);
		expect(row.status).toBe("fail");
		expect(row.detail).toContain("77 days old");
		expect(row.detail).toContain("due for rotation in 13 days (warns under 14)");
		expect(row.problems).toEqual([
			"make a new Service Account, replace the token file, then delete the old account",
		]);
	});

	it("is still due, not over, on day 90, and fails as over from day 91", () => {
		expect(agentTokenAgeRow(daysAgo(90), NOW).detail).toContain("due for rotation in 0 days");
		const row = agentTokenAgeRow(daysAgo(91), NOW);
		expect(row.status).toBe("fail");
		expect(row.detail).toContain("over the 90 days allowed");
	});

	it("uses a policy it is given", () => {
		const row = agentTokenAgeRow(daysAgo(40), NOW, { maxAgeDays: 45, warnDays: 10 });
		expect(row.status).toBe("fail");
		expect(row.detail).toContain("due for rotation in 5 days (warns under 10)");
	});

	it("skips when the file system did not say when the file was changed", () => {
		expect(agentTokenAgeRow(undefined, NOW)).toMatchObject({ status: "skip", id: "agent-token-age" });
	});

	it("never prints a token", () => {
		expect(JSON.stringify(agentTokenAgeRow(daysAgo(80), NOW))).not.toMatch(/ops_/);
	});
});
