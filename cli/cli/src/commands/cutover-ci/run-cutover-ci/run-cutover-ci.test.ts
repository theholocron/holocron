import { spawnSync } from "node:child_process";

import { NonInteractiveError } from "@theholocron/kyber/ui";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { LoadedConfig } from "../../../config/index.js";
import type { Ci, CiRun, PluginLoader } from "../../../plugin/index.js";
import { runCutoverCi } from "./run-cutover-ci.js";
import type { RunCutoverCiInput } from "./run-cutover-ci.type.js";

vi.mock("node:child_process", () => ({ spawnSync: vi.fn() }));

const loaded = (circleci: object | null = {}, ci: string | null = "github"): LoadedConfig =>
	({
		resolved: {
			ci: circleci === null ? {} : { circleci },
			providers: ci === null ? {} : { ci: { cardinality: "single", tuple: { provider: ci } } },
		},
	}) as unknown as LoadedConfig;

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

function loaderFor(ci: Ci | Error) {
	const load = vi.fn(async () => undefined);
	const loadNamedCapability = vi.fn(async () => {
		if (ci instanceof Error) throw ci;
		return ci;
	});
	return { loader: { load, loadNamedCapability } as unknown as PluginLoader, loadNamedCapability };
}

function run(over: Partial<RunCutoverCiInput> & { ci?: Ci | Error } = {}) {
	const lines: string[] = [];
	const { ci, ...rest } = over;
	const { loader, loadNamedCapability } = loaderFor(ci ?? fakeCi().ci);
	return {
		lines,
		loadNamedCapability,
		go: () =>
			runCutoverCi({
				loaded: loaded(),
				context: { repoRoot: "/repo", dryRun: false },
				to: "circleci",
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

describe("runCutoverCi: --from and --to", () => {
	it("defaults --from to the configured provider and says it is not turned off", async () => {
		const report = await run({ yes: true }).go();
		expect(report.rows[0]).toMatchObject({ id: "from", status: "ok" });
		expect(report.rows[0]?.detail).toMatch(/^github, .*not turned off/);
	});

	it("accepts a --from that is the configured provider", async () => {
		expect((await run({ from: "github", yes: true }).go()).status).toBe("ok");
	});

	it("goes on with no configured ci provider and no --from", async () => {
		const report = await run({ loaded: loaded({}, null), yes: true }).go();
		expect(report.status).toBe("ok");
		expect(report.rows[0]?.detail).toMatch(/no `ci` provider is configured/);
	});

	it.each([
		["--from equals --to", { from: "circleci" }, /both circleci/],
		[
			"--from is not the configured provider",
			{ from: "gitlab" },
			/not the configured `ci` provider, which is github/,
		],
		["--from with nothing configured", { from: "github", loaded: loaded({}, null) }, /cannot be checked/],
		["--to is the configured provider", { to: "github" }, /cutting back to it is not implemented/],
	])("refuses when %s, loading nothing", async (_name, over, message) => {
		const { go, loadNamedCapability } = run(over as Partial<RunCutoverCiInput>);
		const report = await go();
		expect(report.status).toBe("fail");
		expect(report.rows).toHaveLength(1);
		expect(report.rows[0]).toMatchObject({ id: "from", detail: expect.stringMatching(message) });
		expect(loadNamedCapability).not.toHaveBeenCalled();
	});
});

describe("runCutoverCi: the target", () => {
	it("loads the plugin named by --to", async () => {
		const { go, loadNamedCapability } = run({ to: "buildkite", yes: true });
		await go();
		expect(loadNamedCapability).toHaveBeenCalledWith("buildkite", {}, "ci");
	});

	it("needs ci.circleci for circleci, before loading anything", async () => {
		const { go, loadNamedCapability, lines } = run({ loaded: loaded(null) });
		expect((await go()).status).toBe("fail");
		expect(lines.join("\n")).toMatch(/ci: \{ circleci: \{\} \}/);
		expect(loadNamedCapability).not.toHaveBeenCalled();
	});

	it("starts a provider with no rules on the branch alone, without ci.circleci", async () => {
		const fake = fakeCi();
		const confirm = vi.fn(async () => true);
		const report = await run({ ci: fake.ci, to: "buildkite", loaded: loaded(null), confirm }).go();
		expect(report.status).toBe("ok");
		expect(confirm).toHaveBeenCalledWith("Start a buildkite run on main?");
		expect(fake.startRun).toHaveBeenCalledWith({ branch: "main" });
	});

	it("fails naming the provider when it cannot be loaded", async () => {
		const report = await run({ ci: new Error("cannot import the package") }).go();
		expect(report.rows.at(-1)?.detail).toMatch(/the circleci plugin could not be loaded.*cannot import/);
	});

	it("fails naming a provider that cannot start a run, even on a dry run", async () => {
		for (const dryRun of [false, true]) {
			const report = await run({
				ci: fakeCi({ startRun: undefined }).ci,
				yes: true,
				context: { repoRoot: "/repo", dryRun },
			}).go();
			expect(report.rows.at(-1)).toMatchObject({
				status: "fail",
				detail: expect.stringContaining("the circleci provider cannot start a run"),
			});
		}
	});
});

describe("runCutoverCi: dry run", () => {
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
		expect(report.rows.at(-1)?.detail).toContain("circleci run on main with holocron_cutover=true");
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

describe("runCutoverCi: the live call", () => {
	it("starts the run on the branch with the parameter set, after --yes", async () => {
		const fake = fakeCi();
		const report = await run({ ci: fake.ci, yes: true, interactive: false }).go();
		expect(fake.startRun).toHaveBeenCalledWith({ branch: "main", parameters: { holocron_cutover: true } });
		expect(report.status).toBe("ok");
		expect(report.rows.find((r) => r.id === "cutover")?.detail).toMatch(
			/started circleci run #7 \(p1\) on main, state created/
		);
		expect(report.rows.at(-1)?.detail).toContain("cutover ci --to circleci --status");
	});

	it("names a run with no number or state plainly", async () => {
		const fake = fakeCi({ startRun: async () => ({ id: "p2" }) });
		const report = await run({ ci: fake.ci, yes: true }).go();
		expect(report.rows.find((r) => r.id === "cutover")?.detail).toMatch(/run \(p2\) on main, state unknown/);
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
		expect(confirm).toHaveBeenCalledWith("Start a circleci run on main with holocron_cutover=true?");
		expect(fake.startRun).not.toHaveBeenCalled();
		expect(report.rows.at(-1)).toMatchObject({ status: "skip" });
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

	it("fails when no branch is checked out and none is named", async () => {
		for (const none of [undefined, ""]) {
			const fake = fakeCi();
			const report = await run({ ci: fake.ci, yes: true, currentBranch: () => none }).go();
			expect(report.rows.at(-1)).toMatchObject({ id: "branch", status: "fail" });
			expect(fake.startRun).not.toHaveBeenCalled();
		}
	});
});

describe("runCutoverCi: the checked-out branch", () => {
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

describe("runCutoverCi: --status", () => {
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

	it("lists the --to provider's runs, reads only and starts nothing, even under --dry-run", async () => {
		const fake = fakeCi();
		fake.listRuns.mockResolvedValue([wf(), wf({ id: "w2", branch: "", sha: "", status: "in_progress" })]);
		const { go, lines, loadNamedCapability } = run({
			ci: fake.ci,
			status: true,
			context: { repoRoot: "/repo", dryRun: true },
		});
		const report = await go();
		const out = lines.join("\n");
		expect(report.status).toBe("ok");
		expect(out).not.toContain("(dry-run)");
		expect(out).toContain("success on main@abcdef1");
		expect(out).toMatch(/in_progress \(https/);
		expect(loadNamedCapability).toHaveBeenCalledWith("circleci", {}, "ci");
		expect(fake.listRuns).toHaveBeenCalledWith({ limit: 10 });
		expect(fake.startRun).not.toHaveBeenCalled();
	});

	it("needs no startRun, and narrows to --branch", async () => {
		const fake = fakeCi({ startRun: undefined });
		const report = await run({ ci: fake.ci, status: true, branch: "feat/x" }).go();
		expect(report.status).toBe("ok");
		expect(fake.listRuns).toHaveBeenCalledWith({ branch: "feat/x", limit: 10 });
		expect(report.rows.at(-1)?.detail).toBe("no runs yet");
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
