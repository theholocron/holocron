/**
 * `holocron cutover circleci [--branch <name>] [--status] [--dry-run] [--yes]` (#3158, spec `tech-circleci-ci-provider`,
 * SPEC-0122): the one call that cuts a repo over to its CircleCI fallback.
 *
 * The config generated from `ci.circleci` gates every job on the pipeline parameter `holocron_cutover` (default
 * `false`), so a push runs nothing. This command starts a pipeline for a branch with that parameter `true`, through the
 * `ci` capability of the `circleci` plugin, which it loads by name: the repo keeps GitHub as its `ci` provider.
 *
 * It starts real work on CircleCI (and spends credits), so it only does so after a question or `--yes`; without a
 * terminal that is a `NonInteractiveError`. `--dry-run` prints the exact request that would be sent and sends nothing,
 * and needs no token. `--status` only reads: the workflows of the project's newest pipelines. Nothing runs in CI or a
 * hook: a person runs it, from a machine that is not GitHub Actions.
 */

import { spawnSync } from "node:child_process";

import { confirm } from "@inquirer/prompts";
import {
	type CheckRow,
	describeError,
	NonInteractiveError,
	printCheckRows,
	printCheckSummary,
	style,
	summariseChecks,
} from "@theholocron/kyber/ui";

import { getLogger } from "../../../observability/logger/index.js";
import { type Ci, PluginLoader } from "../../../plugin/index.js";
import type { CutoverCircleciReport, RunCutoverCircleciInput } from "./run-cutover-circleci.type.js";

/** The pipeline parameter the generated config gates its workflow on. */
const CUTOVER_PARAMETER = "holocron_cutover";

/** The most workflows `--status` prints. */
const STATUS_LIMIT = 10;

/** The checked-out branch of the repo at `cwd`, or `undefined` for a detached head or when git cannot say. */
function gitBranch(cwd: string): string | undefined {
	const result = spawnSync("git", ["branch", "--show-current"], { cwd, encoding: "utf8" });
	return result.status === 0 && result.stdout.trim() !== "" ? result.stdout.trim() : undefined;
}

const row = (id: string, status: CheckRow["status"], detail: string): CheckRow => ({
	id,
	title: id,
	status,
	detail,
	problems: [],
});

/** Runs `holocron cutover circleci`; see the file's comment. */
export async function runCutoverCircleci(input: RunCutoverCircleciInput): Promise<CutoverCircleciReport> {
	/* v8 ignore next -- the console is only used outside tests, which inject `print` */
	const print = input.print ?? ((line: string) => console.log(line));
	const logger = input.logger ?? getLogger();
	const dryRun = Boolean(input.context.dryRun);
	const rows: CheckRow[] = [];
	const finish = (): CutoverCircleciReport => {
		printCheckRows(rows, print);
		const summary = summariseChecks(rows);
		printCheckSummary(summary, print);
		const status = summary.fail > 0 ? "fail" : "ok";
		logger.info({ ...summary, status }, "cutover circleci");
		return { status, rows };
	};
	const fail = (id: string, detail: string): CutoverCircleciReport => {
		rows.push(row(id, "fail", detail));
		return finish();
	};
	print(style.header(`Holocron cutover circleci${dryRun && !input.status ? " (dry-run)" : ""}`));
	print("");

	const settings = input.loaded.resolved.ci?.circleci;
	if (settings === undefined) {
		return fail(
			"config",
			"`ci.circleci` is not set in holocron.config.ts, so this repo has no CircleCI fallback to cut over to (it is opt-in: add `ci: { circleci: {} }`, then `holocron sync`)"
		);
	}
	const mode = settings.mode ?? "fallback";
	rows.push(
		row(
			"config",
			"ok",
			mode === "fallback"
				? "ci.circleci is set, mode fallback: every job waits for the holocron_cutover parameter"
				: `ci.circleci is set, mode ${mode}: its workflows are not gated, so a pipeline of any kind runs them`
		)
	);

	/* v8 ignore start -- the real loader is only built outside tests, which always inject one */
	const loader = input.loader ?? new PluginLoader(input.loaded.resolved, input.context);
	/* v8 ignore stop */
	let ci: Ci;
	try {
		await loader.load();
		ci = (await loader.loadNamedCapability("circleci", {}, "ci")) as Ci;
	} catch (err) {
		return fail("provider", `the circleci plugin could not be loaded for \`ci\`: ${describeError(err)}`);
	}

	if (input.status) return statusRows(ci, input, rows, finish, fail);

	const branch = input.branch ?? (input.currentBranch ?? gitBranch)(input.context.repoRoot);
	if (branch === undefined || branch === "") {
		return fail("branch", "no branch is checked out (a detached head); name one with --branch <name>");
	}
	const start = { branch, parameters: { [CUTOVER_PARAMETER]: true } };

	if (dryRun) {
		if (typeof ci.describeStartRun !== "function") {
			return fail("request", "the circleci provider cannot describe the request it would send");
		}
		let request: ReturnType<NonNullable<Ci["describeStartRun"]>>;
		try {
			request = ci.describeStartRun(start);
		} catch (err) {
			return fail("request", describeError(err));
		}
		print("Would send:");
		print(`  ${request.method} ${request.url}`);
		for (const [name, value] of Object.entries(request.headers)) print(`  ${name}: ${value}`);
		print("");
		for (const line of JSON.stringify(request.body, null, 2).split("\n")) print(`  ${line}`);
		print("");
		rows.push(
			row(
				"cutover",
				"skip",
				`dry run: would start a pipeline on ${branch} with ${CUTOVER_PARAMETER}=true; nothing was sent`
			)
		);
		return finish();
	}

	if (typeof ci.startRun !== "function") {
		return fail("request", "the circleci provider cannot start a run");
	}
	/* v8 ignore next -- the terminal is only asked outside tests, which inject `interactive` */
	const interactive = input.interactive ?? Boolean(process.stdin.isTTY);
	if (!input.yes && !interactive) {
		throw new NonInteractiveError(
			"`cutover circleci` starts a pipeline on CircleCI; pass --yes to run it without asking, --dry-run to preview the request, or --status to only read"
		);
	}
	/* v8 ignore next -- inquirer only runs outside tests, which inject `confirm` */
	const ask = input.confirm ?? ((message: string) => confirm({ message, default: false }));
	if (!input.yes && !(await ask(`Start a CircleCI pipeline on ${branch} with ${CUTOVER_PARAMETER}=true?`))) {
		rows.push(row("cutover", "skip", "not confirmed; nothing was started"));
		return finish();
	}

	try {
		const started = await ci.startRun(start);
		const number = started.number === undefined ? "" : ` #${started.number}`;
		rows.push(
			row(
				"cutover",
				"ok",
				`started pipeline${number} (${started.id}) on ${branch}, state ${started.state ?? "unknown"}`
			)
		);
		rows.push(row("next", "ok", "read it back with `holocron cutover circleci --status`"));
	} catch (err) {
		rows.push(row("cutover", "fail", describeError(err)));
	}
	return finish();
}

/** The `--status` path: the workflows of the newest pipelines, a read that needs a token but starts nothing. */
async function statusRows(
	ci: Ci,
	input: RunCutoverCircleciInput,
	rows: CheckRow[],
	finish: () => CutoverCircleciReport,
	fail: (id: string, detail: string) => CutoverCircleciReport
): Promise<CutoverCircleciReport> {
	try {
		const runs = await ci.listRuns({ ...(input.branch ? { branch: input.branch } : {}), limit: STATUS_LIMIT });
		if (runs.length === 0) rows.push(row("status", "ok", "no pipelines yet"));
		for (const run of runs) {
			const where = [run.branch, run.sha.slice(0, 7)].filter(Boolean).join("@");
			rows.push(
				row(`${run.workflowName} ${run.id}`, "ok", `${run.status}${where ? ` on ${where}` : ""} (${run.url})`)
			);
		}
		return finish();
	} catch (err) {
		return fail("status", describeError(err));
	}
}
