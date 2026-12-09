import { spawnSync } from "node:child_process";

import { NonInteractiveError } from "@theholocron/kyber/ui";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { LoadedConfig } from "../../../config/index.js";
import type { Ci, CiRun, PluginLoader } from "../../../plugin/index.js";
import { runCutoverCircleci } from "./run-cutover-circleci.js";
import type { RunCutoverCircleciInput } from "./run-cutover-circleci.type.js";

vi.mock("node:child_process", () => ({ spawnSync: vi.fn() }));

const loaded = (circleci?: object): LoadedConfig =>
	({ resolved: { ci: circleci === undefined ? {} : { circleci } } }) as unknown as LoadedConfig;

const REQUEST = {
	method: "POST",
	url: "https://circleci.com/api/v2/project/gh/o/r/pipeline",
	headers: { accept: "application/json", "Circle-Token": "<HOLOCRON_CIRCLECI_TOKEN: not shown>" },
	body: { branch: "main", parameters: { holocron_cutover: true } },
};

function fakeCi(over: Partial<Ci> = {}) {
	const startRun = vi.fn(async () => ({ id: "p1", number: 7, state: "created" }));
	const describeStartRun = vi.fn(() => REQUEST);
	const listRuns = vi.fn(async (): Promise<CiRun[]> => []);
	const ci = { key: "ci", providerName: "circleci", startRun, describeStartRun, listRuns, ...over } as unknown as Ci;
	return { ci, startRun, describeStartRun, listRuns };
}

const loaderFor = (ci: Ci | Error) =>
	({
		load: vi.fn(async () => undefined),
		loadNamedCapability: vi.fn(async () => {
			if (ci instanceof Error) throw ci;
			return ci;
		}),
	}) as unknown as PluginLoader;

function run(over: Partial<RunCutoverCircleciInput> & { ci?: Ci | Error } = {}) {
	const lines: string[] = [];
	const { ci, ...rest } = over;
	const loader = loaderFor(ci ?? fakeCi().ci);
	return {
		lines,
		loader,
		go: () =>
			runCutoverCircleci({
				loaded: loaded({}),
				context: { repoRoot: "/repo", dryRun: false },
				loader,
				print: (line) => void lines.push(line),
				currentBranch: () => "main",
				interactive: true,
				...rest,
			}),
	};
}

beforeEach(() => {
	vi.clearAllMocks();
});

describe("runCutoverCircleci: config", () => {
	it("fails when ci.circleci is not set, naming how to opt in", async () => {
		const { go, lines } = run({ loaded: loaded() });
		const report = await go();
		expect(report.status).toBe("fail");
		expect(lines.join("\n")).toMatch(/ci: \{ circleci: \{\} \}/);
	});

	it("says every job waits for the parameter in fallback mode, and that other modes are not gated", async () => {
		const fallback = await run({ loaded: loaded({}), yes: true }).go();
		expect(fallback.rows[0]?.detail).toMatch(/mode fallback/);
		const side = await run({ loaded: loaded({ mode: "side-by-side" }), yes: true }).go();
		expect(side.rows[0]?.detail).toMatch(/mode side-by-side.*not gated/);
	});

	it("fails with the loader's message when the plugin cannot be loaded", async () => {
		const report = await run({ ci: new Error("cannot import the package") }).go();
		expect(report.status).toBe("fail");
		expect(report.rows.at(-1)?.detail).toMatch(/could not be loaded.*cannot import the package/);
	});
});

describe("runCutoverCircleci: dry run", () => {
	it("prints the exact request, sends nothing and calls no start", async () => {
		const fake = fakeCi();
		const { go, lines } = run({ ci: fake.ci, context: { repoRoot: "/repo", dryRun: true } });
		const report = await go();
		const out = lines.join("\n");
		expect(report.status).toBe("ok");
		expect(out).toContain("(dry-run)");
		expect(out).toContain("POST https://circleci.com/api/v2/project/gh/o/r/pipeline");
		expect(out).toContain("Circle-Token: <HOLOCRON_CIRCLECI_TOKEN: not shown>");
		expect(out).toContain('"holocron_cutover": true');
		expect(fake.describeStartRun).toHaveBeenCalledWith({ branch: "main", parameters: { holocron_cutover: true } });
		expect(fake.startRun).not.toHaveBeenCalled();
		expect(report.rows.at(-1)).toMatchObject({ id: "cutover", status: "skip" });
	});

	it("needs no terminal and no --yes", async () => {
		const report = await run({ context: { repoRoot: "/repo", dryRun: true }, interactive: false }).go();
		expect(report.status).toBe("ok");
	});

	it("uses --branch over the checked-out branch", async () => {
		const fake = fakeCi();
		await run({ ci: fake.ci, branch: "feat/x", context: { repoRoot: "/repo", dryRun: true } }).go();
		expect(fake.describeStartRun).toHaveBeenCalledWith(expect.objectContaining({ branch: "feat/x" }));
	});

	it("fails when the provider cannot describe its request, or throws doing it", async () => {
		const none = fakeCi({ describeStartRun: undefined });
		expect(
			(await run({ ci: none.ci, context: { repoRoot: "/repo", dryRun: true } }).go()).rows.at(-1)?.detail
		).toMatch(/cannot describe/);
		const bad = fakeCi({
			describeStartRun: () => {
				throw new Error("no project");
			},
		});
		const report = await run({ ci: bad.ci, context: { repoRoot: "/repo", dryRun: true } }).go();
		expect(report.rows.at(-1)).toMatchObject({ status: "fail", detail: expect.stringContaining("no project") });
	});
});

describe("runCutoverCircleci: the live call", () => {
	it("starts the pipeline on the branch with the parameter set, after --yes", async () => {
		const fake = fakeCi();
		const report = await run({ ci: fake.ci, yes: true, interactive: false }).go();
		expect(fake.startRun).toHaveBeenCalledWith({ branch: "main", parameters: { holocron_cutover: true } });
		expect(report.status).toBe("ok");
		expect(report.rows.find((r) => r.id === "cutover")?.detail).toMatch(
			/started pipeline #7 \(p1\) on main, state created/
		);
		expect(report.rows.at(-1)?.detail).toMatch(/--status/);
	});

	it("names a pipeline with no number or state plainly", async () => {
		const fake = fakeCi({ startRun: async () => ({ id: "p2" }) });
		const report = await run({ ci: fake.ci, yes: true }).go();
		expect(report.rows.find((r) => r.id === "cutover")?.detail).toMatch(/pipeline \(p2\) on main, state unknown/);
	});

	it("refuses without a terminal and without --yes, before any call", async () => {
		const fake = fakeCi();
		const err = await run({ ci: fake.ci, interactive: false })
			.go()
			.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(NonInteractiveError);
		expect(fake.startRun).not.toHaveBeenCalled();
	});

	it("asks first, and starts nothing when the answer is no", async () => {
		const fake = fakeCi();
		const confirm = vi.fn(async () => false);
		const report = await run({ ci: fake.ci, confirm }).go();
		expect(confirm).toHaveBeenCalledWith(expect.stringContaining("main"));
		expect(fake.startRun).not.toHaveBeenCalled();
		expect(report.rows.at(-1)).toMatchObject({ status: "skip" });
	});

	it("starts after a yes", async () => {
		const fake = fakeCi();
		await run({ ci: fake.ci, confirm: async () => true }).go();
		expect(fake.startRun).toHaveBeenCalledTimes(1);
	});

	it("reports the provider's error, such as a missing token, as a failing row", async () => {
		const fake = fakeCi({
			startRun: async () => {
				throw new Error("no CircleCI token found. Pass --token <TOKEN>, set HOLOCRON_CIRCLECI_TOKEN");
			},
		});
		const report = await run({ ci: fake.ci, yes: true }).go();
		expect(report.status).toBe("fail");
		expect(report.rows.at(-1)?.detail).toMatch(/HOLOCRON_CIRCLECI_TOKEN/);
	});

	it("fails when the provider cannot start a run", async () => {
		const report = await run({ ci: fakeCi({ startRun: undefined }).ci, yes: true }).go();
		expect(report.rows.at(-1)).toMatchObject({ status: "fail", detail: expect.stringContaining("cannot start") });
	});

	it("fails when no branch is checked out and none is named", async () => {
		const fake = fakeCi();
		const report = await run({ ci: fake.ci, yes: true, currentBranch: () => undefined }).go();
		expect(report.rows.at(-1)).toMatchObject({ id: "branch", status: "fail" });
		expect(fake.startRun).not.toHaveBeenCalled();
	});

	it("treats an empty branch name as no branch", async () => {
		const report = await run({ yes: true, currentBranch: () => "" }).go();
		expect(report.rows.at(-1)).toMatchObject({ id: "branch", status: "fail" });
	});
});

describe("runCutoverCircleci: the checked-out branch", () => {
	it("reads it from git when the caller injects nothing", async () => {
		vi.mocked(spawnSync).mockReturnValue({ status: 0, stdout: "feat/y\n" } as never);
		const fake = fakeCi();
		await run({ ci: fake.ci, yes: true, currentBranch: undefined }).go();
		expect(spawnSync).toHaveBeenCalledWith(
			"git",
			["branch", "--show-current"],
			expect.objectContaining({ cwd: "/repo" })
		);
		expect(fake.startRun).toHaveBeenCalledWith(expect.objectContaining({ branch: "feat/y" }));
	});

	it("is no branch when git fails or prints nothing", async () => {
		vi.mocked(spawnSync).mockReturnValue({ status: 128, stdout: "" } as never);
		expect((await run({ yes: true, currentBranch: undefined }).go()).rows.at(-1)?.id).toBe("branch");
		vi.mocked(spawnSync).mockReturnValue({ status: 0, stdout: "\n" } as never);
		expect((await run({ yes: true, currentBranch: undefined }).go()).rows.at(-1)?.id).toBe("branch");
	});
});

describe("runCutoverCircleci: --status", () => {
	const wf = (over: Partial<CiRun> = {}): CiRun => ({
		id: "w1",
		workflowName: "ci",
		branch: "main",
		sha: "abcdef1234",
		status: "success",
		url: "https://app.circleci.com/x",
		startedAt: "t",
		...over,
	});

	it("lists the workflows, reads only and starts nothing, even under --dry-run", async () => {
		const fake = fakeCi();
		fake.listRuns.mockResolvedValue([wf(), wf({ id: "w2", branch: "", sha: "", status: "in_progress" })]);
		const { go, lines } = run({ ci: fake.ci, status: true, context: { repoRoot: "/repo", dryRun: true } });
		const report = await go();
		const out = lines.join("\n");
		expect(report.status).toBe("ok");
		expect(out).not.toContain("(dry-run)");
		expect(out).toContain("success on main@abcdef1");
		expect(out).toMatch(/in_progress \(https/);
		expect(fake.listRuns).toHaveBeenCalledWith({ limit: 10 });
		expect(fake.startRun).not.toHaveBeenCalled();
	});

	it("narrows to --branch", async () => {
		const fake = fakeCi();
		await run({ ci: fake.ci, status: true, branch: "feat/x" }).go();
		expect(fake.listRuns).toHaveBeenCalledWith({ branch: "feat/x", limit: 10 });
	});

	it("says when there are no pipelines yet", async () => {
		const report = await run({ status: true }).go();
		expect(report.rows.at(-1)?.detail).toBe("no pipelines yet");
	});

	it("fails with the error, such as a missing token", async () => {
		const fake = fakeCi({
			listRuns: async () => {
				throw new Error("no CircleCI token found");
			},
		});
		const report = await run({ ci: fake.ci, status: true }).go();
		expect(report.status).toBe("fail");
		expect(report.rows.at(-1)?.detail).toMatch(/no CircleCI token/);
	});
});
