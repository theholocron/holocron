/**
 * `holocron check release`: what the next release of each version group holds and where each one is.
 *
 * Read-only. Per release line (a version group, then everything outside them) it reads git for the newest tag and the
 * commits since that count by the semantic-release rules, npm's public registry for what is served, and, through the
 * `ci` provider, the latest release run and its job for the line. `--watch` reads again until every line is done.
 */

import { checkReleaseLines, PRERELEASE_CHANNEL, type ReleaseLine } from "@theholocron/astromech";
import { describeError } from "@theholocron/kyber/ui";

import { getLogger } from "../../../observability/logger/index.js";
import { assertPluginsResolvable, type Ci, type CiJob, type CiRun, PluginLoader } from "../../../plugin/index.js";
import { readDistTags } from "../../doctor-releases/index.js";
import { FINISHED_STATES, type ReleaseLineState } from "../check-release.type.js";
import { jobState } from "../job-state/index.js";
import { lineState } from "../line-state/index.js";
import { planLine } from "../plan-line/index.js";
import { realCheckReleaseIo } from "../real-check-release-io/index.js";
import { releaseLineSpecs } from "../release-line-specs/index.js";
import { renderCheckRelease } from "../render-release-lines/index.js";
import type {
	CheckReleaseReport,
	ReleaseLineReport,
	ReleaseRunReport,
	RunCheckReleaseInput,
} from "./run-check-release.type.js";

const DEFAULT_TIMEOUT_MINUTES = 60;
const DEFAULT_INTERVAL_SECONDS = 30;
/** A tag younger than this is given time to reach npm before it counts as wedged, as `doctor releases` does. */
const GRACE_SECONDS = 30 * 60;
const RUNS_LOOKED_AT = 100;

/** The `ci` provider, or why there is none. */
async function loadCi(input: RunCheckReleaseInput): Promise<{ ci?: Ci; note?: string }> {
	const declared = input.loaded.resolved.providers.ci;
	if (!declared) return { note: "the config has no `ci` provider, so states come from git and npm only" };
	const { providers } = input.loaded.resolved;
	/* v8 ignore start -- the real loader is only built outside tests, which always inject one */
	const loader =
		input.loader ??
		new PluginLoader(
			{
				...input.loaded.resolved,
				providers: { ci: declared, ...(providers.credentials ? { credentials: providers.credentials } : {}) },
			},
			input.context
		);
	/* v8 ignore stop */
	await loader.load();
	assertPluginsResolvable(loader, "check release");
	if (!loader.has("ci")) {
		const failure = loader.loadFailures().find((f) => f.key === "ci");
		return {
			note: `the \`ci\` provider is not available${failure ? ` (${describeError(failure.error)})` : ""}, so states come from git and npm only`,
		};
	}
	return { ci: loader.get("ci") };
}

/** The newest release run on the branch and its jobs. A provider with no job listing gives the run alone. */
async function readRun(ci: Ci, branch: string, notes: string[]): Promise<{ run?: CiRun; jobs?: readonly CiJob[] }> {
	try {
		const runs = await ci.listRuns({ branch, limit: RUNS_LOOKED_AT });
		const run = runs.find((candidate) => candidate.workflowName.toLowerCase() === "release");
		if (!run) {
			notes.push(`no release run on ${branch} in the last ${RUNS_LOOKED_AT} runs`);
			return {};
		}
		if (!ci.listJobs) {
			notes.push(`the ${ci.providerName} provider lists no jobs, so a line's job is not read`);
			return { run };
		}
		return { run, jobs: await ci.listJobs(run.id) };
	} catch (err) {
		notes.push(`could not read the release run: ${describeError(err)}`);
		return {};
	}
}

const seconds = (iso: string): number => Math.floor(Date.parse(iso) / 1000);

/** One sentence on why a line is in its state. */
function sayWhy(
	state: ReleaseLineState,
	line: ReleaseLineReport,
	tag: string | undefined,
	job: string,
	run?: ReleaseRunReport
): string {
	switch (state) {
		case "failed":
			return job === "failed"
				? `its job in run ${run?.id} failed`
				: `${tag} was pushed and npm never received it`;
		case "pending":
			return job === "active"
				? `its job in run ${run?.id} is running`
				: `${tag} was pushed; npm may still be receiving it`;
		case "not started":
			return `${line.count} commit(s) waiting for a release run`;
		case "skipped":
			return `run ${run?.id} saw the commits and finished without cutting a release`;
		case "released":
			return `${tag} is out`;
		default:
			return tag ? `no commit since ${tag} counts` : "no tag yet and no commit counts";
	}
}

/** One read of git, npm and the provider. */
async function readOnce(
	input: RunCheckReleaseInput,
	io: NonNullable<RunCheckReleaseInput["io"]>,
	ci: Ci | undefined,
	notes: string[]
): Promise<CheckReleaseReport> {
	const branch = input.branch ?? "main";
	const channel = branch === PRERELEASE_CHANNEL ? PRERELEASE_CHANNEL : "latest";
	const tip = io.resolveBranch(branch);
	const tags = io.tags();
	const specs = releaseLineSpecs({ tasks: input.loaded.resolved.tasks ?? [] }, io);
	const groups = specs.flatMap((spec) => (spec.group ? [spec.group] : []));

	const npmLines: ReleaseLine[] = specs
		.filter((spec) => spec.packages.length > 0)
		.map((spec) => ({ id: spec.id, tagPrefix: spec.tagPrefix, packages: spec.packages }));
	let checks: ReturnType<typeof checkReleaseLines> = [];
	try {
		const npm = await readDistTags(io, [...new Set(npmLines.flatMap((line) => line.packages))]);
		checks = checkReleaseLines({ lines: npmLines, tags, npm, now: io.now(), graceSeconds: GRACE_SECONDS });
	} catch (err) {
		notes.push(`could not read npm: ${describeError(err)}`);
	}

	const { run, jobs } = ci ? await readRun(ci, branch, notes) : {};
	const runReport = run ? { id: run.id, status: run.status, url: run.url, sha: run.sha } : undefined;
	const lines = specs.map((spec) => {
		const plan = planLine({
			spec,
			groups,
			tags,
			channel,
			commitsSince: (last) => io.commits(last ? `${last}..${tip}` : tip),
		});
		const job = jobState(jobs, spec.id);
		const state = lineState({
			counting: plan.counting.length,
			...(plan.lastTag ? { lastTag: plan.lastTag } : {}),
			...(spec.packages.length > 0
				? { npm: checks.find((check) => check.line === spec.id && check.distTag === channel) }
				: {}),
			...(run
				? {
						run: {
							startedAt: seconds(run.startedAt),
							sawAll: () => {
								const seen = new Set(
									io
										.commits(plan.lastTag ? `${plan.lastTag.name}..${run.sha}` : run.sha)
										.map((c) => c.hash)
								);
								return plan.counting.every((commit) => seen.has(commit.hash));
							},
						},
					}
				: {}),
			job,
		});
		const report: ReleaseLineReport = {
			id: spec.id,
			state,
			...(plan.lastTag ? { current: plan.lastTag.version } : {}),
			...(plan.nextVersion ? { next: plan.nextVersion } : {}),
			count: plan.counting.length,
			...(plan.bump ? { bump: plan.bump } : {}),
			commits: plan.counting.map((commit) => ({ hash: commit.hash, subject: commit.subject })),
			detail: "",
		};
		report.detail = sayWhy(state, report, plan.lastTag?.name, job, runReport);
		return report;
	});
	return {
		status: lines.some((line) => line.state === "failed") ? "fail" : "ok",
		branch,
		channel,
		...(runReport ? { run: runReport } : {}),
		notes,
		lines,
	};
}

const finished = (report: CheckReleaseReport): boolean =>
	report.lines.every((line) => FINISHED_STATES.includes(line.state));

export async function runCheckRelease(input: RunCheckReleaseInput): Promise<CheckReleaseReport> {
	const print = input.print ?? ((line: string) => console.log(line));
	const logger = input.logger ?? getLogger();
	const io = input.io ?? realCheckReleaseIo(input.context.repoRoot);
	const branch = input.branch ?? "main";
	const { ci, note } = await loadCi(input);
	const deadline = io.now() + (input.timeoutMinutes ?? DEFAULT_TIMEOUT_MINUTES) * 60;

	let report: CheckReleaseReport;
	let shown = "";
	for (;;) {
		const notes = note ? [note] : [];
		try {
			if (input.fetch || input.watch) io.fetchTags();
			report = await readOnce(input, io, ci, notes);
		} catch (err) {
			report = {
				status: "fail",
				branch,
				channel: branch === PRERELEASE_CHANNEL ? PRERELEASE_CHANNEL : "latest",
				notes,
				lines: [],
				reason: `could not read the release: ${describeError(err)}`,
			};
			break;
		}
		if (!input.json) {
			const text = renderCheckRelease(report, { commits: input.commits === true }).join("\n");
			if (text !== shown) print(text);
			shown = text;
		}
		if (!input.watch || finished(report)) break;
		if (io.now() >= deadline) {
			report = {
				...report,
				status: "fail",
				reason: `still not done after ${input.timeoutMinutes ?? DEFAULT_TIMEOUT_MINUTES} minutes`,
			};
			if (!input.json) print(`✗ ${report.reason}`);
			break;
		}
		await io.sleep((input.intervalSeconds ?? DEFAULT_INTERVAL_SECONDS) * 1000);
	}
	if (input.json) print(JSON.stringify(report, null, 2));
	else if (report.lines.length === 0 && report.reason) print(`✗ ${report.reason}`);
	logger.info({ status: report.status, branch, lines: report.lines.length }, "check release");
	return report;
}
