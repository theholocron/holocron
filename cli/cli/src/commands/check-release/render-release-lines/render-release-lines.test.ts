import { stripVTControlCharacters } from "node:util";

import { describe, expect, it } from "vitest";

import type { CheckReleaseReport, ReleaseLineReport } from "../run-check-release/index.js";
import { renderCheckRelease } from "./render-release-lines.js";

const line = (over: Partial<ReleaseLineReport>): ReleaseLineReport => ({
	id: "clients",
	state: "nothing",
	count: 0,
	commits: [],
	detail: "",
	...over,
});
const report = (lines: ReleaseLineReport[], over: Partial<CheckReleaseReport> = {}): CheckReleaseReport => ({
	status: "ok",
	branch: "main",
	channel: "latest",
	notes: [],
	lines,
	...over,
});
const text = (r: CheckReleaseReport, commits = false) =>
	renderCheckRelease(r, { commits }).map((l) => stripVTControlCharacters(l));

describe("renderCheckRelease", () => {
	it("names the run, then one line per group with its state, version, commits and why", () => {
		const out = text(
			report(
				[
					line({ id: "utils", state: "released", current: "2.4.0", detail: "utils-v2.4.0 is out" }),
					line({
						id: "clients",
						state: "pending",
						current: "2.12.0",
						next: "2.13.0",
						count: 2,
						bump: "minor",
						detail: "its job is running",
					}),
					line({
						id: "repo",
						state: "not started",
						current: "6.20.0",
						next: "6.20.1",
						count: 1,
						bump: "patch",
						detail: "waiting",
					}),
					line({ id: "ci", state: "failed", detail: "its job failed" }),
					line({ id: "icons", state: "skipped", count: 3, detail: "no release cut" }),
					line({ id: "skills", state: "nothing", current: "1.2.0", detail: "no commit counts" }),
				],
				{ run: { id: 99, status: "in_progress", url: "https://x/runs/99", sha: "abc" } }
			)
		);
		expect(out[0]).toBe("Release run 99 on main: in_progress  https://x/runs/99");
		expect(out[1]).toMatch(/^✓ utils\s+released\s+2\.4\.0\s+utils-v2\.4\.0 is out$/);
		expect(out[2]).toMatch(
			/^→ clients\s+pending\s+2\.12\.0 → 2\.13\.0\s+2 commits \(minor\)\s+its job is running$/
		);
		expect(out[3]).toMatch(/^⚠ repo\s+not started\s+6\.20\.0 → 6\.20\.1\s+1 commit \(patch\)\s+waiting$/);
		expect(out[4]).toMatch(/^✗ ci\s+failed\s+next latest\s+its job failed$/);
		expect(out[5]).toMatch(/^⚠ icons\s+skipped\s+next latest\s+3 commits\s+no release cut$/);
		expect(out[6]).toMatch(/^· skills\s+nothing\s+1\.2\.0\s+no commit counts$/);
	});

	it("says so when there is no release run, and names a prerelease channel's version as the next one", () => {
		const out = text(
			report(
				[line({ id: "repo", state: "not started", current: "5.0.0-alpha.9", count: 1, detail: "waiting" })],
				{ channel: "alpha" }
			)
		);
		expect(out[0]).toBe("No release run found on main");
		expect(out[1]).toMatch(/5\.0\.0-alpha\.9 → next alpha/);
	});

	it("shows a line with no tag yet as a dash while nothing counts", () => {
		expect(text(report([line({ id: "templates", state: "nothing" })]))[1]).toMatch(/templates\s+nothing\s+-/);
	});

	it("lists the counting commits under a line with --commits, and the notes at the end", () => {
		const out = text(
			report(
				[
					line({
						state: "not started",
						count: 1,
						commits: [{ hash: "abcdef0123456", subject: "feat: x" }],
						detail: "waiting",
					}),
				],
				{
					notes: ["could not read npm: down"],
				}
			),
			true
		);
		expect(out).toContain("      feat: x (abcdef0)");
		expect(out.at(-1)).toBe("note: could not read npm: down");
		expect(
			text(
				report([
					line({ state: "not started", count: 1, commits: [{ hash: "abcdef0123456", subject: "feat: x" }] }),
				])
			).join("\n")
		).not.toContain("feat: x");
	});
});
