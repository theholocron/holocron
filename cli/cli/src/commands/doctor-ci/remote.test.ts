import { afterEach, describe, expect, it, vi } from "vitest";

import { runDoctorCi } from "./doctor-ci.js";
import type { CiWorkflowFile, RemoteFetch, RunDoctorCiInput } from "./doctor-ci.type.js";
import { frozenRow } from "./frozen-row.js";
import { hostedPaths } from "./hosted-paths.js";
import { refsRow } from "./refs-row.js";
import { remoteRows } from "./remote-rows.js";
import { tagRow } from "./tag-row.js";

const HOLOCRON = "https://raw.githubusercontent.com/theholocron/holocron/ci-v1";
const FROZEN = "https://raw.githubusercontent.com/theholocron/.github/main/.github/workflows";
const TAG = "https://api.github.com/repos/theholocron/holocron/git/ref/tags/ci-v1";
const LISTING = "https://api.github.com/repos/theholocron/.github/contents/.github/workflows";

/** A reader that answers from a table and 404s anything else; it records what was asked. */
function reader(table: Record<string, number | { status: number; text: string }>): RemoteFetch & { asked: string[] } {
	const asked: string[] = [];
	const read = (async (url: string) => {
		asked.push(url);
		const hit = table[url];
		if (hit === undefined) return { status: 404, text: "" };
		return typeof hit === "number" ? { status: hit, text: "" } : hit;
	}) as RemoteFetch & { asked: string[] };
	read.asked = asked;
	return read;
}

const wf = (file: string, ...uses: string[]): CiWorkflowFile => ({
	file,
	text: ["name: x", "jobs:", "  a:", ...uses.map((u) => `    uses: ${u}`)].join("\n"),
});
const step = (file: string, action: string): CiWorkflowFile => ({
	file,
	text: `jobs:\n  a:\n    steps:\n      - uses: ${action}\n        name: n\n      - uses: actions/checkout@abc # v1\n`,
});

describe("hostedPaths", () => {
	it("finds each workflow and action named at ci-v1, once, with the files that name it", () => {
		const found = hostedPaths([
			wf("a.yml", "theholocron/holocron/.github/workflows/test-unit.yml@ci-v1"),
			wf("b.yml", "theholocron/holocron/.github/workflows/test-unit.yml@ci-v1", "./.github/workflows/local.yml"),
			step("c.yml", "theholocron/holocron/ci/actions/notify@ci-v1"),
			wf(
				"d.yml",
				"theholocron/holocron/.github/workflows/old.yml@main",
				"theholocron/.github/.github/workflows/x.yml@main"
			),
		]);
		expect(found).toEqual([
			{ path: ".github/workflows/test-unit.yml", files: ["a.yml", "b.yml"] },
			{ path: "ci/actions/notify", files: ["c.yml"] },
		]);
	});
});

describe("tagRow", () => {
	it("passes with the commit when the tag exists", async () => {
		const row = await tagRow(
			reader({ [TAG]: { status: 200, text: '{"object":{"sha":"43d4b0167e0086ddfe252b598222d0b1df2f0062"}}' } })
		);
		expect(row).toMatchObject({ id: "tag", status: "ok", detail: "at 43d4b0167" });
	});
	it("passes without a commit when the answer names none", async () => {
		expect(await tagRow(reader({ [TAG]: { status: 200, text: "{}" } }))).toMatchObject({
			status: "ok",
			detail: "found",
		});
	});
	it("fails when there is no tag, and skips when it cannot be read", async () => {
		expect(await tagRow(reader({}))).toMatchObject({ status: "fail", detail: "no such tag" });
		expect(await tagRow(reader({ [TAG]: 403 }))).toMatchObject({
			status: "skip",
			detail: expect.stringContaining("HTTP 403"),
		});
		expect(await tagRow(reader({ [TAG]: 0 }))).toMatchObject({
			status: "skip",
			detail: expect.stringContaining("no answer"),
		});
	});
});

describe("refsRow", () => {
	const callers = [
		wf("a.yml", "theholocron/holocron/.github/workflows/test-unit.yml@ci-v1"),
		step("b.yml", "theholocron/holocron/ci/actions/notify@ci-v1"),
	];
	it("passes when every file and action is at the tag (an action by action.yml or action.yaml)", async () => {
		const yml = reader({
			[`${HOLOCRON}/.github/workflows/test-unit.yml`]: 200,
			[`${HOLOCRON}/ci/actions/notify/action.yml`]: 200,
		});
		expect(await refsRow(callers, yml)).toMatchObject({ status: "ok", detail: "2 found at ci-v1" });
		const yaml = reader({
			[`${HOLOCRON}/.github/workflows/test-unit.yml`]: 200,
			[`${HOLOCRON}/ci/actions/notify/action.yaml`]: 200,
		});
		expect(await refsRow(callers, yaml)).toMatchObject({ status: "ok" });
	});
	it("fails naming the missing path and the files that name it", async () => {
		const row = await refsRow(callers, reader({ [`${HOLOCRON}/.github/workflows/test-unit.yml`]: 200 }));
		expect(row).toMatchObject({ status: "fail", detail: "1 of 2 missing at ci-v1" });
		expect(row.problems).toEqual(["ci/actions/notify: not at ci-v1 (named by b.yml)"]);
	});
	it("skips, and does not fail, when a path cannot be read at all", async () => {
		const row = await refsRow(callers, reader({ [`${HOLOCRON}/.github/workflows/test-unit.yml`]: 429 }));
		expect(row).toMatchObject({ status: "skip", detail: expect.stringContaining("HTTP 429") });
	});
	it("skips when an action's action.yml cannot be read, and says so when nothing answered", async () => {
		const action = [step("b.yml", "theholocron/holocron/ci/actions/notify@ci-v1")];
		expect(await refsRow(action, reader({ [`${HOLOCRON}/ci/actions/notify/action.yml`]: 500 }))).toMatchObject({
			status: "skip",
			detail: "could not read ci/actions/notify (HTTP 500)",
		});
		expect(await refsRow(action, reader({ [`${HOLOCRON}/ci/actions/notify/action.yml`]: 0 }))).toMatchObject({
			status: "skip",
			detail: "could not read ci/actions/notify (HTTP no answer)",
		});
	});
	it("skips when no workflow names a file at the tag", async () => {
		expect(await refsRow([wf("a.yml", "./.github/workflows/x.yml")], reader({}))).toMatchObject({ status: "skip" });
	});
});

describe("frozenRow", () => {
	const listing = JSON.stringify([{ name: "lint.yml" }, { name: "test.yml" }, { name: "README.md" }, { name: 3 }]);
	const marked = "# AUTO-GENERATED\n# DEPRECATED — frozen copy.\nname: x\n";
	it("passes when every workflow carries the notice", async () => {
		const row = await frozenRow(
			reader({
				[LISTING]: { status: 200, text: listing },
				[`${FROZEN}/lint.yml`]: { status: 200, text: marked },
				[`${FROZEN}/test.yml`]: { status: 200, text: marked },
			})
		);
		expect(row).toMatchObject({ status: "ok", detail: "2 of 2 carry the notice" });
	});
	it("fails naming each workflow with no notice", async () => {
		const row = await frozenRow(
			reader({
				[LISTING]: { status: 200, text: listing },
				[`${FROZEN}/lint.yml`]: { status: 200, text: marked },
				[`${FROZEN}/test.yml`]: { status: 200, text: "name: test\n" },
			})
		);
		expect(row).toMatchObject({ status: "fail", detail: "1 of 2 carry no notice" });
		expect(row.problems).toEqual(['test.yml: no "DEPRECATED — frozen copy" notice']);
	});
	it("leaves out a hand-maintained workflow, and passes when only those are left", async () => {
		const live = "# HAND-MAINTAINED\nname: Tag\n";
		const tagOnly = JSON.stringify([{ name: "tag.yml" }]);
		expect(
			await frozenRow(
				reader({
					[LISTING]: { status: 200, text: tagOnly },
					[`${FROZEN}/tag.yml`]: { status: 200, text: live },
				})
			)
		).toMatchObject({ status: "ok", detail: "none left (1 hand-maintained)" });
		const row = await frozenRow(
			reader({
				[LISTING]: { status: 200, text: JSON.stringify([{ name: "tag.yml" }, { name: "lint.yml" }]) },
				[`${FROZEN}/tag.yml`]: { status: 200, text: live },
				[`${FROZEN}/lint.yml`]: { status: 200, text: "name: lint\n" },
			})
		);
		expect(row).toMatchObject({ status: "fail", detail: "1 of 1 carry no notice" });
	});
	it("skips when the listing, its JSON or a file cannot be read", async () => {
		expect(await frozenRow(reader({ [LISTING]: 500 }))).toMatchObject({
			status: "skip",
			detail: expect.stringContaining("HTTP 500"),
		});
		expect(await frozenRow(reader({ [LISTING]: 0 }))).toMatchObject({
			detail: "could not list them (HTTP no answer)",
		});
		expect(await frozenRow(reader({ [LISTING]: { status: 200, text: "<html>" } }))).toMatchObject({
			detail: "the listing was not JSON",
		});
		const row = await frozenRow(
			reader({
				[LISTING]: { status: 200, text: listing },
				[`${FROZEN}/lint.yml`]: { status: 200, text: marked },
				[`${FROZEN}/test.yml`]: 0,
			})
		);
		expect(row).toMatchObject({ status: "skip", detail: expect.stringContaining("test.yml") });
	});
});

describe("doctor ci --remote", () => {
	const io = { workflows: () => [wf("ci.a.yml", "theholocron/holocron/.github/workflows/test-unit.yml@ci-v1")] };
	const input = (extra: Partial<RunDoctorCiInput>): RunDoctorCiInput =>
		({
			loaded: { resolved: { tasks: [] }, filepath: "x" },
			context: { repoRoot: "/x" },
			io,
			print: () => {},
			...extra,
		}) as never;

	it("adds the three rows only with remote, and never reads the network without it", async () => {
		const read = reader({});
		const off = await runDoctorCi(input({ fetchText: read }));
		expect(off.rows.map((row) => row.id)).not.toContain("tag");
		expect(read.asked).toEqual([]);
		const on = await runDoctorCi(input({ remote: true, fetchText: read }));
		expect(on.rows.map((row) => row.id)).toEqual(expect.arrayContaining(["tag", "refs", "frozen"]));
		expect(on.status).toBe("fail");
	});

	afterEach(() => vi.unstubAllGlobals());
	it("reads through fetch when no reader is injected", async () => {
		const fetchMock = vi.fn(async () => new Response("", { status: 404 }));
		vi.stubGlobal("fetch", fetchMock);
		const on = await runDoctorCi(input({ remote: true }));
		expect(on.rows.map((row) => row.id)).toEqual(expect.arrayContaining(["tag", "refs", "frozen"]));
		expect(fetchMock).toHaveBeenCalled();
	});

	it("lists the three rows in order", async () => {
		const rows = await remoteRows([], reader({}));
		expect(rows.map((row) => row.id)).toEqual(["tag", "refs", "frozen"]);
	});
});
