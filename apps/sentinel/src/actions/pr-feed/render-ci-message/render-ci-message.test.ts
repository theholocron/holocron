import { describe, expect, it } from "vitest";

import { ciMessageMarker } from "../ci-message-marker/index.js";
import type { CiVerdict } from "../pr-feed.type.js";
import { renderCiMessage } from "./render-ci-message.js";

const SHA = "abc1234def5678";

function verdict(over: Partial<CiVerdict> = {}): CiVerdict {
	return {
		repo: "theholocron/holocron",
		sha: SHA,
		conclusion: "failure",
		runUrl: "https://github.com/run/1",
		failed: [],
		...over,
	};
}

function failed(count: number): CiVerdict["failed"] {
	return Array.from({ length: count }, (_, i) => ({
		name: `check-${i + 1}`,
		url: `https://github.com/check/${i + 1}`,
	}));
}

describe("renderCiMessage", () => {
	it("says CI passed with a short sha and a link, ending with the marker", () => {
		const text = renderCiMessage(verdict({ conclusion: "success" }));
		expect(text).toBe(
			`✅ CI passed on abc1234 ([run](https://github.com/run/1))\n${ciMessageMarker(SHA, "success")}`
		);
	});

	it("says CI failed with no list when no check is named", () => {
		const text = renderCiMessage(verdict());
		expect(text).toContain("❌ CI failed on abc1234 (failure)");
		expect(text).not.toContain("- [");
		expect(text).not.toContain("and ");
		expect(text.endsWith("-# ci: abc1234def5678 failure")).toBe(true);
	});

	it("lists one failed check", () => {
		expect(renderCiMessage(verdict({ failed: failed(1) }))).toContain("- [check-1](https://github.com/check/1)");
	});

	it("lists five failed checks without a rest line", () => {
		const text = renderCiMessage(verdict({ failed: failed(5) }));
		expect(text.match(/^- \[/gm)).toHaveLength(5);
		expect(text).not.toContain("more");
	});

	it("cuts eight at five and counts the rest", () => {
		const text = renderCiMessage(verdict({ failed: failed(8) }));
		expect(text.match(/^- \[/gm)).toHaveLength(5);
		expect(text).not.toContain("check-6");
		expect(text).toContain("and 3 more");
	});

	it("says and 1 more for six", () => {
		expect(renderCiMessage(verdict({ failed: failed(6) }))).toContain("and 1 more");
	});

	it("names the failed step after the job link, short and on one line", () => {
		const text = renderCiMessage(
			verdict({ failed: [{ name: "job", url: "https://github.com/job/1", step: "Run [tests]\n`now` (all)" }] })
		);
		expect(text).toContain("- [job](https://github.com/job/1) (step: Run tests now all)");
		const long = renderCiMessage(verdict({ failed: [{ name: "job", url: "u", step: "x".repeat(100) }] }));
		expect(long).toContain(`(step: ${"x".repeat(59)}…)`);
	});

	it("lists a failed job with no step name as the link alone", () => {
		expect(renderCiMessage(verdict({ failed: [{ name: "job", url: "u" }] }))).toContain("- [job](u)\n");
	});

	it("never links every expected check", () => {
		expect(renderCiMessage(verdict({ failed: failed(2) }))).not.toContain("Every expected check");
	});

	it("links the run's logs when there is a logs url, before the marker", () => {
		const lines = renderCiMessage(verdict({ logsUrl: "https://app.axiom.co/o/query?x" })).split("\n");
		expect(lines.at(-2)).toBe("[Logs](https://app.axiom.co/o/query?x)");
		expect(lines.at(-1)).toBe(ciMessageMarker(SHA, "failure"));
		expect(renderCiMessage(verdict())).not.toContain("[Logs]");
	});

	it("leaves a pass unchanged even with a logs url", () => {
		expect(renderCiMessage(verdict({ conclusion: "success", logsUrl: "https://x" }))).toBe(
			`✅ CI passed on abc1234 ([run](https://github.com/run/1))\n${ciMessageMarker(SHA, "success")}`
		);
	});

	it("names timed_out and cancelled", () => {
		expect(renderCiMessage(verdict({ conclusion: "timed_out" }))).toContain("(timed_out)");
		expect(renderCiMessage(verdict({ conclusion: "cancelled" }))).toContain("(cancelled)");
	});

	it("round trips the marker: the last line is exactly ciMessageMarker", () => {
		for (const conclusion of ["success", "failure", "timed_out", "cancelled"] as const) {
			const lines = renderCiMessage(verdict({ conclusion, failed: failed(2) })).split("\n");
			expect(lines.at(-1)).toBe(ciMessageMarker(SHA, conclusion));
		}
	});
});
