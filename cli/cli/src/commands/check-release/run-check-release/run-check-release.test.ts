import { stripVTControlCharacters } from "node:util";

import { describe, expect, it, vi } from "vitest";

import type { CiJob, CiRun } from "../../../plugin/index.js";
import { fakeLoader, loadedWith } from "../../migrate/migrate.testing.js";
import type { CheckReleaseIo, ReleaseCommit } from "../check-release.type.js";
import { runCheckRelease } from "./run-check-release.js";
import type { RunCheckReleaseInput } from "./run-check-release.type.js";

const NOW = 2_000_000;
const iso = (seconds: number) => new Date(seconds * 1000).toISOString();
const RUN_START = NOW - 600;

const commit = (hash: string, subject: string, files: string[]): ReleaseCommit => ({ hash, subject, body: "", files });
const clientsFeat = commit("c1", "feat(clients): a thing", ["clients/x/a.ts"]);
const cliFix = commit("c2", "fix(cli): a fix", ["cli/cli/a.ts"]);

/** A repo with the `clients` group and everything else: tags, commits per range, npm. */
function makeIo(
	over: {
		tags?: { name: string; createdAt?: number }[];
		commits?: (range: string) => ReleaseCommit[];
		npm?: Record<string, Record<string, string> | undefined>;
		npmError?: Error;
		branchError?: Error;
		now?: () => number;
	} = {}
) {
	const calls = { fetch: 0, sleeps: [] as number[], ranges: [] as string[] };
	const io: CheckReleaseIo = {
		tags: () => over.tags ?? [],
		packages: (scope) => (scope.group === "clients" ? ["@x/c"] : scope.group === "ci" ? [] : ["@x/cli"]),
		distTags: async (name) => {
			if (over.npmError) throw over.npmError;
			return over.npm?.[name];
		},
		now: over.now ?? (() => NOW),
		commits: (range) => {
			calls.ranges.push(range);
			return over.commits ? over.commits(range) : [];
		},
		resolveBranch: (branch) => {
			if (over.branchError) throw over.branchError;
			return `tip-of-${branch}`;
		},
		fetchTags: () => void (calls.fetch += 1),
		sleep: async (ms) => void calls.sleeps.push(ms),
	};
	return { io, calls };
}

const run = (over: Partial<CiRun> = {}): CiRun => ({
	id: 99,
	workflowName: "release",
	branch: "main",
	sha: "runsha",
	status: "in_progress",
	url: "https://x/runs/99",
	startedAt: iso(RUN_START),
	...over,
});
const job = (name: string, status: string): CiJob => ({ id: name, name, status });

function ci(runs: CiRun[], jobs: CiJob[] | (() => CiJob[]) | undefined) {
	return {
		providerName: "github",
		listRuns: vi.fn(async () => runs),
		...(jobs === undefined ? {} : { listJobs: vi.fn(async () => (typeof jobs === "function" ? jobs() : jobs)) }),
	};
}

const loaded = (providers: Record<string, unknown> = { ci: "github" }, groups = ["clients"]) => {
	const base = loadedWith(providers);
	return { ...base, resolved: { ...base.resolved, tasks: [{ name: "release", with: { groups } }] } } as never;
};

async function check(
	setup: {
		io?: CheckReleaseIo;
		ci?: unknown;
		providers?: Record<string, unknown>;
		loader?: unknown;
		groups?: string[];
	},
	input: Partial<RunCheckReleaseInput> = {}
) {
	const lines: string[] = [];
	const report = await runCheckRelease({
		loaded: loaded(setup.providers, setup.groups),
		context: { repoRoot: "/repo" },
		io: setup.io ?? makeIo().io,
		...(setup.ci !== undefined || setup.loader !== undefined
			? { loader: (setup.loader ?? fakeLoader({ ci: setup.ci })) as never }
			: {}),
		print: (line) => lines.push(stripVTControlCharacters(line)),
		...input,
	});
	return { report, output: lines.join("\n"), lines };
}

const stateOf = (report: Awaited<ReturnType<typeof check>>["report"], id: string) =>
	report.lines.find((line) => line.id === id);

describe("runCheckRelease: reading git and npm alone", () => {
	it("says what each line would release, and that no ci provider was read", async () => {
		const { io } = makeIo({
			tags: [{ name: "clients-v2.12.0" }, { name: "v6.20.0" }],
			commits: () => [clientsFeat],
			npm: { "@x/c": { latest: "2.12.0" }, "@x/cli": { latest: "6.20.0" } },
		});
		const { report, output } = await check({ io, providers: {} });
		expect(report.status).toBe("ok");
		expect(report.run).toBeUndefined();
		expect(stateOf(report, "clients")).toMatchObject({
			state: "not started",
			current: "2.12.0",
			next: "2.13.0",
			count: 1,
			bump: "minor",
		});
		expect(stateOf(report, "repo")).toMatchObject({ state: "nothing", current: "6.20.0", count: 0 });
		expect(report.notes).toEqual(["the config has no `ci` provider, so states come from git and npm only"]);
		expect(output).toContain("No release run found on main");
		expect(output).toContain("1 commit (minor)");
	});

	it("fails a line whose newest tag npm never received, and passes the run's exit status on", async () => {
		const { io } = makeIo({
			tags: [{ name: "clients-v2.12.0", createdAt: NOW - 7200 }],
			npm: { "@x/c": { latest: "2.11.0" } },
		});
		const { report } = await check({ io, providers: {} });
		expect(report.status).toBe("fail");
		expect(stateOf(report, "clients")).toMatchObject({
			state: "failed",
			detail: "clients-v2.12.0 was pushed and npm never received it",
		});
	});

	it("is pending while a fresh tag may still be reaching npm", async () => {
		const { io } = makeIo({
			tags: [{ name: "clients-v2.12.0", createdAt: NOW - 60 }],
			npm: { "@x/c": { latest: "2.11.0" } },
		});
		const { report } = await check({ io, providers: {} });
		expect(stateOf(report, "clients")).toMatchObject({
			state: "pending",
			detail: "clients-v2.12.0 was pushed; npm may still be receiving it",
		});
	});

	it("names a line with no tag and no counting commit, and the first version a line with commits would get", async () => {
		const { io } = makeIo({ commits: () => [cliFix] });
		const { report } = await check({ io, providers: {} });
		expect(stateOf(report, "clients")).toMatchObject({
			state: "nothing",
			detail: "no tag yet and no commit counts",
		});
		expect(stateOf(report, "repo")).toMatchObject({
			state: "not started",
			next: "1.0.0",
			detail: "1 commit(s) waiting for a release run",
		});
	});

	it("reads the newest tag's reason for a line with nothing to release", async () => {
		const { io } = makeIo({ tags: [{ name: "v6.20.0" }], npm: { "@x/cli": { latest: "6.20.0" } } });
		const { report } = await check({ io, providers: {} });
		expect(stateOf(report, "repo")?.detail).toBe("no commit since v6.20.0 counts");
	});

	it("keeps going with a note when npm cannot be read", async () => {
		const { io } = makeIo({ npmError: new Error("registry down"), commits: () => [cliFix] });
		const { report } = await check({ io, providers: {} });
		expect(report.notes).toContain("could not read npm: registry down");
		expect(stateOf(report, "repo")?.state).toBe("not started");
	});

	it("fails with the reason when git cannot be read", async () => {
		const { io } = makeIo({ branchError: new Error("no branch main here or on origin") });
		const { report, output } = await check({ io, providers: {} });
		expect(report).toMatchObject({
			status: "fail",
			lines: [],
			reason: "could not read the release: no branch main here or on origin",
		});
		expect(output).toContain("✗ could not read the release: no branch main here or on origin");
	});

	it("reads a group that only tags: released once its tag is cut, with no npm package to wait for", async () => {
		const { io } = makeIo({
			tags: [{ name: "ci-v1.10.2", createdAt: RUN_START + 30 }],
			commits: (range) => (range.startsWith("ci-v") ? [] : [cliFix]),
		});
		const provider = ci([run({ status: "success" })], [job("release ci / Semantic release", "success")]);
		const { report } = await check({ io, ci: provider, groups: ["ci"] });
		expect(stateOf(report, "ci")).toMatchObject({
			state: "released",
			current: "1.10.2",
			detail: "ci-v1.10.2 is out",
		});
	});

	it("names the prerelease channel when git cannot be read on the alpha branch", async () => {
		const { io } = makeIo({ branchError: new Error("nope") });
		const { report } = await check({ io, providers: {} }, { branch: "alpha" });
		expect(report).toMatchObject({ status: "fail", branch: "alpha", channel: "alpha" });
	});

	it("reads the alpha branch's prerelease channel", async () => {
		const { io, calls } = makeIo({
			tags: [{ name: "v7.0.0-alpha.4" }],
			commits: () => [cliFix],
			npm: { "@x/cli": { alpha: "7.0.0-alpha.4" } },
		});
		const { report } = await check({ io, providers: {} }, { branch: "alpha" });
		expect(report).toMatchObject({ branch: "alpha", channel: "alpha" });
		expect(stateOf(report, "repo")).toMatchObject({ state: "not started", current: "7.0.0-alpha.4" });
		expect(stateOf(report, "repo")?.next).toBeUndefined();
		expect(calls.ranges).toContain("v7.0.0-alpha.4..tip-of-alpha");
	});
});

describe("runCheckRelease: with the latest release run", () => {
	const jobs = (clients: string, repo: string) => [
		job("release clients / Semantic release", clients),
		job("release / Semantic release", repo),
	];

	it("reads the run, a running job as pending and a finished one that cut its tag as released", async () => {
		const { io } = makeIo({
			tags: [
				{ name: "clients-v2.12.0", createdAt: RUN_START - 3600 },
				{ name: "v6.21.0", createdAt: RUN_START + 120 },
			],
			commits: (range) => (range.startsWith("clients-v2.12.0") ? [clientsFeat] : []),
			npm: { "@x/c": { latest: "2.12.0" }, "@x/cli": { latest: "6.21.0" } },
		});
		const { report, output } = await check({ io, ci: ci([run()], jobs("in_progress", "success")) });
		expect(report.run).toEqual({ id: 99, status: "in_progress", url: "https://x/runs/99", sha: "runsha" });
		expect(stateOf(report, "clients")).toMatchObject({ state: "pending", detail: "its job in run 99 is running" });
		expect(stateOf(report, "repo")).toMatchObject({
			state: "released",
			current: "6.21.0",
			detail: "v6.21.0 is out",
		});
		expect(report.status).toBe("ok");
		expect(output).toContain("Release run 99 on main: in_progress  https://x/runs/99");
	});

	it("takes the newest run named release, ignoring other workflows", async () => {
		const { io } = makeIo();
		const provider = ci([run({ id: 1, workflowName: "ci" }), run({ id: 2, workflowName: "Release" })], []);
		const { report } = await check({ io, ci: provider });
		expect(report.run?.id).toBe(2);
		expect(provider.listRuns).toHaveBeenCalledWith({ branch: "main", limit: 100 });
	});

	it("fails a line whose job failed", async () => {
		const { io } = makeIo({ commits: () => [clientsFeat] });
		const { report } = await check({ io, ci: ci([run({ status: "failure" })], jobs("failure", "skipped")) });
		expect(report.status).toBe("fail");
		expect(stateOf(report, "clients")).toMatchObject({ state: "failed", detail: "its job in run 99 failed" });
	});

	it("calls a finished green job that saw the commits and cut nothing skipped", async () => {
		const { io, calls } = makeIo({
			tags: [{ name: "clients-v2.12.0", createdAt: RUN_START - 3600 }],
			commits: (range) =>
				range === "clients-v2.12.0..tip-of-main" || range === "clients-v2.12.0..runsha" ? [clientsFeat] : [],
			npm: { "@x/c": { latest: "2.12.0" } },
		});
		const { report } = await check({ io, ci: ci([run({ status: "success" })], jobs("success", "success")) });
		expect(stateOf(report, "clients")).toMatchObject({
			state: "skipped",
			detail: "run 99 saw the commits and finished without cutting a release",
		});
		expect(calls.ranges).toContain("clients-v2.12.0..runsha");
	});

	it("reads a line with no tag from the run's commit alone", async () => {
		const { io, calls } = makeIo({ commits: () => [cliFix] });
		const { report } = await check({ io, ci: ci([run({ status: "success" })], jobs("success", "success")) });
		expect(stateOf(report, "repo")?.state).toBe("skipped");
		expect(calls.ranges).toContain("runsha");
	});

	it("is not started when a commit landed after the run", async () => {
		const { io } = makeIo({
			tags: [{ name: "clients-v2.12.0", createdAt: RUN_START - 3600 }],
			commits: (range) => (range === "clients-v2.12.0..tip-of-main" ? [clientsFeat] : []),
			npm: { "@x/c": { latest: "2.12.0" } },
		});
		const { report } = await check({ io, ci: ci([run({ status: "success" })], jobs("success", "success")) });
		expect(stateOf(report, "clients")?.state).toBe("not started");
	});

	it("notes that there is no release run, and that a provider lists no jobs", async () => {
		const none = await check({ ci: ci([], []) });
		expect(none.report.run).toBeUndefined();
		expect(none.report.notes).toEqual(["no release run on main in the last 100 runs"]);
		const noJobs = await check({ ci: ci([run()], undefined) });
		expect(noJobs.report.run?.id).toBe(99);
		expect(noJobs.report.notes).toEqual(["the github provider lists no jobs, so a line's job is not read"]);
	});

	it("notes a provider that cannot be read and carries on from git and npm", async () => {
		const provider = {
			providerName: "github",
			listRuns: vi.fn(async () => Promise.reject(new Error("401 bad credentials"))),
		};
		const { report } = await check({ io: makeIo({ commits: () => [cliFix] }).io, ci: provider });
		expect(report.notes).toEqual(["could not read the release run: 401 bad credentials"]);
		expect(stateOf(report, "repo")?.state).toBe("not started");
	});

	it("notes a ci provider that did not load, with or without a reason", async () => {
		const failed = await check({ loader: fakeLoader({}, { ci: "plugin missing" }) });
		expect(failed.report.notes[0]).toMatch(
			/^the `ci` provider is not available \(.*plugin missing.*\), so states come from git and npm only$/
		);
		const silent = await check({ loader: fakeLoader({}) });
		expect(silent.report.notes).toEqual([
			"the `ci` provider is not available, so states come from git and npm only",
		]);
	});

	it("lists the commits that count with commits, and prints JSON with json", async () => {
		const { io } = makeIo({ commits: () => [clientsFeat] });
		const withCommits = await check({ io, providers: {} }, { commits: true });
		expect(withCommits.output).toContain("feat(clients): a thing (c1)");
		const json = await check({ io, providers: {} }, { json: true });
		expect(json.lines).toHaveLength(1);
		expect(JSON.parse(json.lines[0]!)).toMatchObject({ status: "ok", branch: "main", channel: "latest" });
	});

	it("prints the reason as JSON too when git cannot be read", async () => {
		const { io } = makeIo({ branchError: new Error("nope") });
		const { lines } = await check({ io, providers: {} }, { json: true });
		expect(JSON.parse(lines[0]!)).toMatchObject({ status: "fail", reason: "could not read the release: nope" });
	});

	it("fetches the tags first with fetch", async () => {
		const { io, calls } = makeIo();
		await check({ io, providers: {} }, { fetch: true });
		expect(calls.fetch).toBe(1);
		const second = makeIo();
		await check({ io: second.io, providers: {} });
		expect(second.calls.fetch).toBe(0);
	});
});

describe("runCheckRelease --watch", () => {
	it("reads again until every line is done, fetching each time and printing only what changed", async () => {
		let polls = 0;
		const states = [jobs("in_progress"), jobs("in_progress"), jobs("success")];
		function jobs(status: string) {
			return [job("release clients / Semantic release", status), job("release / Semantic release", "success")];
		}
		const { io, calls } = makeIo({
			tags: [
				{ name: "clients-v2.12.0", createdAt: RUN_START - 3600 },
				{ name: "v6.21.0", createdAt: RUN_START + 60 },
			],
			commits: (range) => (range.startsWith("clients-v2.12.0..tip") && polls < 3 ? [clientsFeat] : []),
			npm: { "@x/c": { latest: "2.12.0" }, "@x/cli": { latest: "6.21.0" } },
		});
		const provider = ci([run()], () => states[Math.min(polls++, states.length - 1)]!);
		const { report, lines } = await check({ io, ci: provider }, { watch: true });
		expect(polls).toBe(3);
		expect(calls.fetch).toBe(3);
		expect(calls.sleeps).toEqual([30_000, 30_000]);
		// the table of the first two reads is the same, so it is printed once, and the third differs
		expect(lines).toHaveLength(2);
		expect(report.lines.map((line) => line.state)).toEqual(["nothing", "released"]);
	});

	it("waits the interval it is given", async () => {
		let polls = 0;
		const provider = ci([run()], () => [
			job("release clients / Semantic release", polls++ === 0 ? "queued" : "success"),
			job("release / Semantic release", "success"),
		]);
		const { io, calls } = makeIo();
		await check({ io, ci: provider }, { watch: true, intervalSeconds: 2 });
		expect(calls.sleeps).toEqual([2000]);
	});

	it("stops with a failure when it is still not done at the timeout", async () => {
		let clock = NOW;
		const { io, calls } = makeIo({ now: () => clock, commits: () => [cliFix] });
		io.sleep = async (ms) => {
			calls.sleeps.push(ms);
			clock += ms / 1000;
		};
		const { report, output } = await check(
			{ io, providers: {} },
			{ watch: true, timeoutMinutes: 2, intervalSeconds: 60 }
		);
		expect(report).toMatchObject({ status: "fail", reason: "still not done after 2 minutes" });
		expect(output).toContain("✗ still not done after 2 minutes");
		expect(calls.sleeps).toEqual([60_000, 60_000]);
	});

	it("uses an hour as the default timeout and keeps the table off the screen with json", async () => {
		let clock = NOW;
		const { io } = makeIo({ now: () => clock, commits: () => [cliFix] });
		io.sleep = async () => void (clock += 1800);
		const { report, lines } = await check({ io, providers: {} }, { watch: true, json: true });
		expect(report.reason).toBe("still not done after 60 minutes");
		expect(lines).toHaveLength(1);
		expect(JSON.parse(lines[0]!).status).toBe("fail");
	});

	it("stops at the first read when no line has anything to do", async () => {
		const { io, calls } = makeIo();
		const { report } = await check({ io, providers: {} }, { watch: true });
		expect(report.lines.every((line) => line.state === "nothing")).toBe(true);
		expect(calls.sleeps).toEqual([]);
	});
});
