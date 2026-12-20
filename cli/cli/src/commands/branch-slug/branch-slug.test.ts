import { describe, expect, it } from "vitest";

import { branchSlug } from "./branch-slug.js";

describe("branchSlug", () => {
	it("lowercases and joins runs of other characters with one dash", () => {
		expect(branchSlug("feat/Add_Login--Now")).toBe("feat-add-login-now");
		expect(branchSlug("--x--")).toBe("x");
	});

	it("falls back when nothing usable is left", () => {
		expect(branchSlug("///")).toBe("branch");
	});

	it("cuts a long slug and keeps two long branches apart", () => {
		const a = branchSlug(`${"a".repeat(80)}-one`, 30);
		const b = branchSlug(`${"a".repeat(80)}-two`, 30);
		expect(a).toHaveLength(30);
		expect(a).toMatch(/^a+-[0-9a-f]{8}$/);
		expect(a).not.toBe(b);
		expect(branchSlug(`${"a".repeat(80)}-one`, 30)).toBe(a);
	});

	it("never leaves a double dash where it cuts", () => {
		const slug = branchSlug(`${"ab-".repeat(20)}end`, 20);
		expect(slug).not.toMatch(/--/);
		expect(slug.length).toBeLessThanOrEqual(20);
	});
});
