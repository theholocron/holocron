import { describe, expect, it } from "vitest";

import { releaseMarker } from "../release-marker/index.js";
import { renderRelease } from "./render-release.js";

const packages = [{ name: "@x/a", version: "1.0.0", distTag: "latest" }];
const change = (n: number, issues: number[] = [n]) => ({ subject: `feat(cli): change number ${n}`, issues });
const base = { id: "v1", tag: "v1", repo: "o/r", packages };

describe("renderRelease with changes", () => {
	it("lists the changes after the link and before the marker, with linked tickets", () => {
		const { message } = renderRelease({
			...base,
			changes: [change(1, [1, 2]), { subject: "fix: no ticket", issues: [] }],
		});
		expect(message.split("\n")).toEqual([
			"**v1** released: 1 package on latest",
			"<https://github.com/o/r/releases/tag/v1>",
			"- feat(cli): change number 1 [#1](<https://github.com/o/r/issues/1>) [#2](<https://github.com/o/r/issues/2>)",
			"- fix: no ticket",
			releaseMarker("v1"),
		]);
	});

	it("is unchanged with no changes", () => {
		expect(renderRelease({ ...base, changes: [] }).message).toBe(renderRelease(base).message);
	});

	it("shows eight and says how many more", () => {
		const { message } = renderRelease({ ...base, changes: Array.from({ length: 11 }, (_, i) => change(i + 1)) });
		expect(message.match(/^- feat/gm)).toHaveLength(8);
		expect(message).toContain("\n- and 3 more\n");
		expect(message.split("\n").at(-1)).toBe(releaseMarker("v1"));
	});

	it("shows eight with no more line when there are exactly eight", () => {
		const { message } = renderRelease({ ...base, changes: Array.from({ length: 8 }, (_, i) => change(i + 1)) });
		expect(message).not.toContain("more");
	});

	it("cuts on a line inside 2,000 characters and counts what it left out", () => {
		const long = (n: number) => ({ subject: `feat: ${"x".repeat(400)} ${n}`, issues: [n] });
		const { message } = renderRelease({ ...base, changes: Array.from({ length: 8 }, (_, i) => long(i + 1)) });
		expect(message.length).toBeLessThanOrEqual(2000);
		const kept = message.match(/^- feat/gm)!.length;
		expect(kept).toBeLessThan(8);
		expect(message).toContain(`- and ${8 - kept} more`);
		// Each kept line still ends in its whole ticket link.
		for (const line of message.split("\n").filter((l) => l.startsWith("- feat"))) {
			expect(line).toMatch(/\[#\d+\]\(<https:\/\/github\.com\/o\/r\/issues\/\d+>\)$/);
		}
		expect(message.split("\n").at(-1)).toBe(releaseMarker("v1"));
	});

	it("keeps only the more line when one change cannot fit", () => {
		const { message } = renderRelease({ ...base, changes: [{ subject: "y".repeat(2100), issues: [] }] });
		expect(message.length).toBeLessThanOrEqual(2000);
		expect(message).toContain("- and 1 more");
	});
});
