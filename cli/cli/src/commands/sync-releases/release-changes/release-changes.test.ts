import { describe, expect, it } from "vitest";

import { releaseChanges } from "./release-changes.js";
import type { ReleaseGit } from "./release-changes.type.js";

const log = (...commits: [string, string?][]) => commits.map(([s, b = ""]) => `${s}\0${b}\0`).join("");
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
		expect(args).toEqual(["log", "--no-merges", "-z", "--format=%s%x00%b", "a..b"]);
	});

	it("keeps order, skips release commits and empty records, links a trailing PR once", () => {
		const out = log(
			["chore(release): 5.0.0 [skip ci]"],
			["feat(cli): ✨ add x (#12)", "Closes #12\nRefs #3, #4\n\nSome long body #99"],
			["fix: no ticket"],
			["docs: y", "fixes: #5"],
			["chore(release-notes): document the process"]
		);
		expect(releaseChanges("/r", "a", "b", fake(out))).toEqual([
			{ subject: "feat(cli): ✨ add x", issues: [12, 3, 4] },
			{ subject: "fix: no ticket", issues: [] },
			{ subject: "docs: y", issues: [5] },
			{ subject: "chore(release-notes): document the process", issues: [] },
		]);
	});

	it("reads a record with no body field", () => {
		expect(releaseChanges("/r", "a", "b", fake("feat: lone"))).toEqual([{ subject: "feat: lone", issues: [] }]);
	});

	it("reads a log that already has whole pairs", () => {
		expect(releaseChanges("/r", "a", "b", fake("feat: x\0Closes #4"))).toEqual([
			{ subject: "feat: x", issues: [4] },
		]);
	});

	it("cannot be given a change by a commit body", () => {
		const out = log(["fix: real", "\u001e\u001ffeat: fake\u001e Closes #1"]);
		expect(releaseChanges("/r", "a", "b", fake(out))).toEqual([{ subject: "fix: real", issues: [] }]);
	});
});
