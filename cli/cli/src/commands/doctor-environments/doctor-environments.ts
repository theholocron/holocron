/**
 * `holocron doctor environments` — do the deployment environments the config relies on exist?
 *
 * Read-only. The environments that must exist are the ones `setup` creates (when an `environments`
 * provider is configured) and every environment `repo.secrets.environments` names, since a secret can only be
 * set on one that exists. An environment that exists but is not expected is never a problem; it is listed as an
 * information row (`environments-undeclared`) unless `doctor.manualEnvironments` names it. With no provider and
 * nothing named, nothing is declared; with no provider but some named, the row is a skip with the reason.
 */

import {
	type CheckRow,
	declaredVsActual,
	printCheckRows,
	printCheckSummary,
	summariseChecks,
} from "@theholocron/kyber/ui";
import { errorMessage } from "@theholocron/misc-utils";

import type { RepoEnvironment } from "../../config/index.js";
import { getLogger } from "../../observability/logger/index.js";
import { assertPluginsResolvable, PluginLoader } from "../../plugin/index.js";
import { missingTokenReason } from "../missing-token/index.js";
import { whyMissing } from "../notifications-channel-add/index.js";
import { declaredEnvironments } from "../setup/declared-environments/index.js";
import type { DoctorEnvironmentsReport, RunDoctorEnvironmentsInput } from "./doctor-environments.type.js";
import { environmentProblems } from "./environment-problems/index.js";

const ID = "environments";
const TITLE = "environments exist";
const UNDECLARED_ID = "environments-undeclared";
const UNDECLARED_TITLE = "environments nothing declares";

export async function runDoctorEnvironments(input: RunDoctorEnvironmentsInput): Promise<DoctorEnvironmentsReport> {
	const print = input.print ?? ((line: string) => console.log(line));
	const logger = input.logger ?? getLogger();
	const loader = input.loader ?? new PluginLoader(input.loaded.resolved, input.context);
	await loader.load();
	assertPluginsResolvable(loader, "doctor environments");

	const named = Object.keys(input.loaded.resolved.repo?.secrets?.environments ?? {});
	const rows = await checkEnvironments(
		loader,
		named,
		input.loaded.resolved.repo?.environments ?? [],
		input.loaded.resolved.doctor?.manualEnvironments ?? []
	);
	const row = rows[0]!;

	printCheckRows(rows, print);
	const summary = summariseChecks(rows);
	printCheckSummary(summary, print);

	logger.info({ ...summary, status: row.status }, "doctor environments");
	return {
		status: row.status,
		rows,
		summary,
		...(row.status === "skip" ? { reason: row.detail } : {}),
	};
}

// ── helpers ──────────────────────────────────────────────────────────

async function checkEnvironments(
	loader: PluginLoader,
	named: string[],
	declared: readonly RepoEnvironment[],
	manual: readonly string[]
): Promise<CheckRow[]> {
	const make = (status: CheckRow["status"], detail: string, problems: string[] = []): CheckRow => ({
		id: ID,
		title: TITLE,
		status,
		detail,
		problems,
	});
	// Expected: each Environment `repo.environments` declares (`setup` makes them; their reviewers, wait timer and
	// self-review rule are compared too, #2674) and each one a secret is set on. Nothing else is: `setup` makes no
	// Environment of its own, so a repository that declares none has nothing to check.
	const names = [
		...new Set([...declaredEnvironments(declared).map((env) => env.name), ...named].map((n) => n.toLowerCase())),
	];
	const known = new Set([...names, ...manual.map((n) => n.toLowerCase())]);
	const undeclaredRows = (have: readonly { name: string }[]): CheckRow[] => {
		// An Environment that exists but nothing declares is information, never a failure: a workflow may make one
		// through the deployments API, and `setup` never deletes one.
		const undeclared = have.map((env) => env.name).filter((name) => !known.has(name.toLowerCase()));
		return undeclared.length === 0
			? []
			: [
					{
						id: UNDECLARED_ID,
						title: UNDECLARED_TITLE,
						status: "skip",
						detail: `${undeclared.length} not declared: ${undeclared.join(", ")}`,
						problems: [],
					},
				];
	};
	if (names.length === 0) {
		// Nothing to expect, so nothing can fail here, but the undeclared ones are still listed when the provider can be read.
		if (!loader.has("environments")) return [make("ok", "none declared")];
		try {
			return [
				make("ok", "none declared"),
				...undeclaredRows(await loader.get("environments").listEnvironments()),
			];
		} catch {
			return [make("ok", "none declared")];
		}
	}
	if (!loader.has("environments")) {
		return [make("skip", whyMissing(loader, "environments", "no `environments` provider to check them with"))];
	}
	try {
		const have = await loader.get("environments").listEnvironments();
		const problems = [
			...declaredVsActual(
				new Map(names.map((name) => [name, true])),
				new Map(have.map((env) => [env.name.toLowerCase(), true])),
				{ noun: "environment", flagExtra: false }
			),
			...environmentProblems(declared, have),
		];
		const main =
			problems.length > 0
				? make("fail", `${problems.length} problem(s)`, problems)
				: make("ok", `${names.length} of ${names.length} exist`);
		return [main, ...undeclaredRows(have)];
	} catch (err) {
		const noToken = missingTokenReason(err);
		return [noToken !== undefined ? make("skip", noToken) : make("fail", errorMessage(err))];
	}
}
