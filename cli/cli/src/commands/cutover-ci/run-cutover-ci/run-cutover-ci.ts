/**
 * `holocron cutover ci --to <provider> [--from <provider>] [--branch <name>] [--status] [--dry-run] [--yes]` (#3158,
 * spec `tech-circleci-ci-provider`, SPEC-0122): the one call that cuts a repo's checks over to another `ci` provider.
 *
 * `--to` names a plugin, loaded by that name for its `ci` capability, so the repo keeps its configured `ci` provider.
 * `--from` states the source and is checked against that configured provider. Nothing is turned off at the source:
 * GitHub Actions is not disabled by this. Cutting back (`--to` the configured provider) is not implemented.
 *
 * What the target needs from the config, and what its run is started with, is `cutoverTarget()`. For CircleCI that is
 * `ci.circleci` and the pipeline parameter `holocron_cutover`, which the generated config gates every job on (default
 * `false`), so a push runs nothing until this command starts a pipeline.
 *
 * It starts real work at the provider (and spends credits), so it only does so after a question or `--yes`; without a
 * terminal that is a `NonInteractiveError`. `--dry-run` prints the exact request that would be sent and sends nothing,
 * and needs no token. `--status` only reads the `--to` provider's newest runs. A person runs it, never CI or a hook.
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
import { cutoverTarget } from "../cutover-targets/index.js";
import type { CutoverCiReport, RunCutoverCiInput } from "./run-cutover-ci.type.js";

/** The most runs `--status` prints. */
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

/** Why `--from` and `--to` cannot be used together with the configured `ci` provider, or `undefined` when they can. */
function endsProblem(from: string | undefined, to: string, configured: string | undefined): string | undefined {
	if (from !== undefined && from === to) return `--from and --to are both ${to}; there is nothing to cut over`;
	if (from !== undefined && from !== configured) {
		return configured === undefined
			? `--from ${from} cannot be checked: no \`ci\` provider is configured`
			: `--from ${from} is not the configured \`ci\` provider, which is ${configured}`;
	}
	if (to === configured) {
		return `${to} is the configured \`ci\` provider, and cutting back to it is not implemented`;
	}
	return undefined;
}

/** Runs `holocron cutover ci`; see the file's comment. */
export async function runCutoverCi(input: RunCutoverCiInput): Promise<CutoverCiReport> {
	/* v8 ignore next -- the console is only used outside tests, which inject `print` */
	const print = input.print ?? ((line: string) => console.log(line));
	const logger = input.logger ?? getLogger();
	const dryRun = Boolean(input.context.dryRun);
	const { to } = input;
	const rows: CheckRow[] = [];
	const finish = (): CutoverCiReport => {
		printCheckRows(rows, print);
		const summary = summariseChecks(rows);
		printCheckSummary(summary, print);
		const status = summary.fail > 0 ? "fail" : "ok";
		logger.info({ ...summary, status, to }, "cutover ci");
		return { status, rows };
	};
	const fail = (id: string, detail: string): CutoverCiReport => {
		rows.push(row(id, "fail", detail));
		return finish();
	};
	print(style.header(`Holocron cutover ci${dryRun && !input.status ? " (dry-run)" : ""}`));
	print("");

	const entry = input.loaded.resolved.providers.ci;
	const configured = entry && "tuple" in entry ? entry.tuple.provider : undefined;
	const problem = endsProblem(input.from, to, configured);
	if (problem !== undefined) return fail("from", problem);
	rows.push(
		row(
			"from",
			"ok",
			configured === undefined
				? "no `ci` provider is configured, so there is no source to check"
				: `${configured}, the configured \`ci\` provider; it is not turned off by this`
		)
	);

	const target = cutoverTarget(to, input.loaded);
	if ("problem" in target) return fail("config", target.problem);
	rows.push(row("config", "ok", target.detail));

	/* v8 ignore start -- the real loader is only built outside tests, which always inject one */
	const loader = input.loader ?? new PluginLoader(input.loaded.resolved, input.context);
	/* v8 ignore stop */
	let ci: Ci;
	try {
		await loader.load();
		ci = (await loader.loadNamedCapability(to, {}, "ci")) as Ci;
	} catch (err) {
		return fail("provider", `the ${to} plugin could not be loaded for \`ci\`: ${describeError(err)}`);
	}

	if (input.status) return statusRows(ci, input, rows, finish, fail);

	if (typeof ci.startRun !== "function") {
		return fail("provider", `the ${to} provider cannot start a run (it has no \`startRun\`)`);
	}

	const branch = input.branch ?? (input.currentBranch ?? gitBranch)(input.context.repoRoot);
	if (branch === undefined || branch === "") {
		return fail("branch", "no branch is checked out (a detached head); name one with --branch <name>");
	}
	const parameters = Object.entries(target.parameters);
	const withParameters =
		parameters.length === 0 ? "" : ` with ${parameters.map(([name, value]) => `${name}=${value}`).join(", ")}`;
	const start = { branch, ...(parameters.length === 0 ? {} : { parameters: target.parameters }) };

	if (dryRun) {
		if (typeof ci.describeStartRun !== "function") {
			return fail("request", `the ${to} provider cannot describe the request it would send`);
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
			row("cutover", "skip", `dry run: would start a ${to} run on ${branch}${withParameters}; nothing was sent`)
		);
		return finish();
	}

	/* v8 ignore next -- the terminal is only asked outside tests, which inject `interactive` */
	const interactive = input.interactive ?? Boolean(process.stdin.isTTY);
	if (!input.yes && !interactive) {
		throw new NonInteractiveError(
			`\`cutover ci\` starts a run on ${to}; pass --yes to run it without asking, --dry-run to preview the request, or --status to only read`
		);
	}
	/* v8 ignore next -- inquirer only runs outside tests, which inject `confirm` */
	const ask = input.confirm ?? ((message: string) => confirm({ message, default: false }));
	if (!input.yes && !(await ask(`Start a ${to} run on ${branch}${withParameters}?`))) {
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
				`started ${to} run${number} (${started.id}) on ${branch}, state ${started.state ?? "unknown"}`
			)
		);
		rows.push(row("next", "ok", `read it back with \`holocron cutover ci --to ${to} --status\``));
	} catch (err) {
		rows.push(row("cutover", "fail", describeError(err)));
	}
	return finish();
}

/** The `--status` path: the newest runs of the `--to` provider, a read that needs a token but starts nothing. */
async function statusRows(
	ci: Ci,
	input: RunCutoverCiInput,
	rows: CheckRow[],
	finish: () => CutoverCiReport,
	fail: (id: string, detail: string) => CutoverCiReport
): Promise<CutoverCiReport> {
	try {
		const runs = await ci.listRuns({ ...(input.branch ? { branch: input.branch } : {}), limit: STATUS_LIMIT });
		if (runs.length === 0) rows.push(row("status", "ok", "no runs yet"));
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
