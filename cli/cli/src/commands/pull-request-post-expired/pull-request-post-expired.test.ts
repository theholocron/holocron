import { describe, expect, it } from "vitest";

import { pullRequestPostExpired } from "./pull-request-post-expired.js";

const NOW = new Date("2026-12-01T00:00:00Z");

describe("pullRequestPostExpired", () => {
	it("is true only when it closed more than retainDays ago", () => {
		expect(pullRequestPostExpired("2026-11-20T00:00:00Z", 10, NOW)).toBe(true);
		expect(pullRequestPostExpired("2026-11-22T00:00:00Z", 10, NOW)).toBe(false);
		expect(pullRequestPostExpired("2026-11-21T00:00:00Z", 10, NOW)).toBe(false);
	});

	it("is false with no retainDays or no close time", () => {
		expect(pullRequestPostExpired("2020-01-01T00:00:00Z", undefined, NOW)).toBe(false);
		expect(pullRequestPostExpired(undefined, 1, NOW)).toBe(false);
	});
});
