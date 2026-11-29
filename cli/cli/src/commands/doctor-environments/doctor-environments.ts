/**
 * `holocron doctor environments` — do the deployment environments the config relies on exist?
 *
 * Read-only. The environments that must exist are the ones `setup` creates (when an `environments`
 * provider is configured) and every environment `repo.secrets.environments` names, since a secret can only be
 * set on one that exists. An environment that exists but is not expected is never a problem. With no provider and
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

export async function runDoctorEnvironments(input: RunDoctorEnvironmentsInput): Promise<DoctorEnvironmentsReport> {
	const print = input.print ?? ((line: string) => console.log(line));
	const logger = input.logger ?? getLogger();
	const loader = input.loader ?? new PluginLoader(input.loaded.resolved, input.context);
	await loader.load();
	assertPluginsResolvable(loader, "doctor environments");

	const named = Object.keys(input.loaded.resolved.repo?.secrets?.environments ?? {});
	const row = await checkEnvironments(loader, named, input.loaded.resolved.repo?.environments ?? []);

	printCheckRows([row], print);
	const summary = summariseChecks([row]);
	printCheckSummary(summary, print);

	logger.info({ ...summary, status: row.status }, "doctor environments");
	return {
		status: row.status,
		rows: [row],
		summary,
		...(row.status === "skip" ? { reason: row.detail } : {}),
	};
}

// ── helpers ──────────────────────────────────────────────────────────

async function checkEnvironments(
	loader: PluginLoader,
	named: string[],
	declared: readonly RepoEnvironment[]
): Promise<CheckRow> {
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
	if (names.length === 0) return make("ok", "none declared");
	if (!loader.has("environments")) {
		return make("skip", whyMissing(loader, "environments", "no `environments` provider to check them with"));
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
		return problems.length > 0
			? make("fail", `${problems.length} problem(s)`, problems)
			: make("ok", `${names.length} of ${names.length} exist`);
	} catch (err) {
		const noToken = missingTokenReason(err);
		return noToken !== undefined ? make("skip", noToken) : make("fail", errorMessage(err));
	}
}
