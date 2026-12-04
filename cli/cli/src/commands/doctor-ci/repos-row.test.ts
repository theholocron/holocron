import { describe, expect, it } from "vitest";

import type { ScannedRepo } from "../probe/references/index.js";
import { runDoctorCi } from "./doctor-ci.js";
import { reposRow } from "./repos-row.js";

const repo = (name: string, text: string): ScannedRepo => ({
	name,
	isTemplate: false,
	files: () => [{ path: ".github/workflows/ci.yml", text }],
});
const call = "    uses: acme/.github/.github/workflows/test.yml@main";

describe("reposRow", () => {
	it("fails naming each repository that still has a live call, and not the host", () => {
		const row = reposRow("acme", () => [
			repo("a", `${call}\n${call}`),
			repo("b", call),
			repo("clean", "    uses: acme/holocron/.github/workflows/test.yml@ci-v1"),
			repo(".github", call),
		]);
		expect(row).toMatchObject({ id: "repos", status: "fail", detail: "2 of 4 repositories" });
		expect(row.problems).toEqual(["a: 2 live calls", "b: 1 live call"]);
	});

	it("ignores a mention that is not a uses: line", () => {
		expect(reposRow("acme", () => [repo("a", "# was acme/.github/.github/workflows/x.yml")])).toMatchObject({
			status: "ok",
			detail: "1 repositories scanned",
		});
	});

	it("skips with no org", () => {
		expect(reposRow(undefined)).toMatchObject({ status: "skip", detail: "the config has no org to scan" });
	});

	it("skips, never fails, when the scan cannot run", () => {
		const throws = () => {
			throw new Error("gh: not found\nmore");
		};
		expect(reposRow("acme", throws)).toMatchObject({
			status: "skip",
			detail: "could not scan the org (gh: not found)",
		});
		const odd = () => {
			throw "boom";
		};
		expect(reposRow("acme", odd)).toMatchObject({
			status: "skip",
			detail: "could not scan the org (unknown error)",
		});
	});
});

describe("doctor ci --scan", () => {
	const input = (extra: object) =>
		({
			loaded: { resolved: { tasks: [], org: "acme" }, filepath: "x" },
			context: { repoRoot: "/x" },
			io: { workflows: () => [] },
			print: () => {},
			...extra,
		}) as never;

	it("adds the repos row only with scan, reading the org from the config", async () => {
		const scanRepos = (org: string) => [repo(`${org}-app`, call.replace("acme", org))];
		expect((await runDoctorCi(input({ scanRepos }))).rows.map((r) => r.id)).not.toContain("repos");
		const on = await runDoctorCi(input({ scan: true, scanRepos }));
		expect(on.rows.find((r) => r.id === "repos")).toMatchObject({ status: "fail", detail: "1 of 1 repositories" });
		expect(on.status).toBe("fail");
	});

	it("prefers the org of the run's context", async () => {
		const seen: string[] = [];
		await runDoctorCi(
			input({
				scan: true,
				context: { repoRoot: "/x", org: "ctx" },
				scanRepos: (org: string) => (seen.push(org), []),
			})
		);
		expect(seen).toEqual(["ctx"]);
	});
});
