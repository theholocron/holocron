import { describe, expect, it } from "vitest";

import { releaseChanges } from "./release-changes.js";
import type { ReleaseGit } from "./release-changes.type.js";

const F = "\u001f";
const R = "\u001e";
const log = (...commits: [string, string?][]) => commits.map(([s, b = ""]) => `${s}${F}${b}${R}`).join("\n");
const fake =
	(out: string): ReleaseGit =>
	() =>
		out;

describe("releaseChanges", () => {
	it("has none without a from", () => {
		expect(releaseChanges("/r", undefined, "t", fake("never"))).toEqual([]);
	});

	it("has none when git fails", () => {
		const git: ReleaseGit = () => {
			throw new Error("bad range");
		};
		expect(releaseChanges("/r", "a", "b", git)).toEqual([]);
	});

	it("asks git for the range without merges", () => {
		let args: string[] = [];
		releaseChanges("/r", "a", "b", (_c, a) => {
			args = a;
			return "";
		});
		expect(args).toEqual(["log", "--no-merges", `--format=%s${F}%b${R}`, "a..b"]);
	});

	it("reads the real git for an empty range", () => {
		expect(releaseChanges(process.cwd(), "HEAD", "HEAD")).toEqual([]);
	});

	it("falls back to none for a range the real git cannot read", () => {
		expect(releaseChanges(process.cwd(), "no-such-rev-xyz", "HEAD")).toEqual([]);
	});

	it("keeps order, skips release commits and empty records, links a trailing PR once", () => {
		const out = log(
			["chore(release): 5.0.0 [skip ci]"],
			["feat(cli): ✨ add x (#12)", "Closes #12\nRefs #3, #4\n\nSome long body #99"],
			["fix: no ticket"],
			["docs: y", "fixes: #5"]
		);
		expect(releaseChanges("/r", "a", "b", fake(`${out}\n`))).toEqual([
			{ subject: "feat(cli): ✨ add x", issues: [12, 3, 4] },
			{ subject: "fix: no ticket", issues: [] },
			{ subject: "docs: y", issues: [5] },
		]);
	});

	it("reads a record with no body field", () => {
		expect(releaseChanges("/r", "a", "b", fake("feat: lone"))).toEqual([{ subject: "feat: lone", issues: [] }]);
	});
});
