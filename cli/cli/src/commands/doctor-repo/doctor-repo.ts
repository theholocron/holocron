/**
 * `holocron doctor repo` — do the repository settings `setup` writes match the config?
 *
 * Read-only. One row per group `setup` manages through the `source` capability, each only when the config
 * declares it: description and homepage, default branch and merge settings, topics, custom properties, labels, team
 * access, branch protection and security settings (see {@link repoChecks}). Something that exists but is not declared
 * is a problem only where `setup` would remove it (topics, stale labels, a ruleset's rules). A group that cannot
 * be read because there is no provider, the provider lacks the read method or the token is missing is a skip with the
 * reason, not a failure. Variables, secrets and environments have their own checks.
 */

import { type CheckRow, printCheckRows, printCheckSummary, summariseChecks } from "@theholocron/kyber/ui";
import { errorMessage } from "@theholocron/misc-utils";

import { getLogger } from "../../observability/logger/index.js";
import { assertPluginsResolvable, PluginLoader } from "../../plugin/index.js";
import { coverageStatusContexts } from "../coverage-status-contexts/index.js";
import { missingTokenReason } from "../missing-token/index.js";
import { whyMissing } from "../notifications-channel-add/index.js";
import type { DoctorRepoReport, RepoCheck, RepoCheckResult, RunDoctorRepoInput } from "./doctor-repo.type.js";
import { issueTypesRow } from "./issue-types-check/index.js";
import { prettierConfigRow } from "./prettier-config-row/index.js";
import { repoChecks } from "./repo-checks.js";

export async function runDoctorRepo(input: RunDoctorRepoInput): Promise<DoctorRepoReport> {
	const print = input.print ?? ((line: string) => console.log(line));
	const logger = input.logger ?? getLogger();
	const loader = input.loader ?? new PluginLoader(input.loaded.resolved, input.context);
	await loader.load();
	assertPluginsResolvable(loader, "doctor repo");

	const checks = repoChecks(
		input.loaded.resolved,
		input.context.repoRoot,
		coverageStatusContexts({
			loader,
			repoRoot: input.context.repoRoot,
			docsCoverage: input.loaded.resolved.repoValidation?.docsCoverage,
		})
	);
	const rows: CheckRow[] = [];
	if (!loader.has("source")) {
		const why = whyMissing(loader, "source", "no `source` provider to read the repository with");
		for (const check of checks) rows.push(row(check, { skip: why }));
	} else {
		const source = loader.get("source");
		for (const check of checks) {
			if (typeof source[check.needs] !== "function") {
				rows.push(row(check, { skip: `provider does not implement ${check.needs}` }));
				continue;
			}
			try {
				rows.push(row(check, await check.run(source)));
			} catch (err) {
				const noToken = missingTokenReason(err);
				if (noToken !== undefined) rows.push(row(check, { skip: noToken }));
				else
					rows.push({
						id: check.id,
						title: check.title,
						status: "fail",
						detail: errorMessage(err),
						problems: [],
					});
			}
		}
	}

	// The organization's issue Types are read through `issues`, not `source`, so the row sits beside the others.
	rows.push(
		await issueTypesRow(
			input.loaded.resolved.issueTypes,
			loader.has("issues") ? loader.get("issues") : undefined,
			whyMissing(loader, "issues", "no `issues` provider to read the issue Types with")
		)
	);

	// The Prettier config is a local file, so its row needs no provider (#3335).
	const prettierRow = await prettierConfigRow(input.context.repoRoot, input.loaded.resolved.repo?.prettier);
	if (prettierRow !== undefined) rows.push(prettierRow);

	printCheckRows(rows, print);
	const summary = summariseChecks(rows);
	printCheckSummary(summary, print);

	const status = summary.fail > 0 ? "fail" : summary.ok === 0 ? "skip" : "ok";
	logger.info({ ...summary, status }, "doctor repo");
	return {
		status,
		rows,
		summary,
		...(status === "skip" ? { reason: rows.map((r) => r.detail).join("; ") } : {}),
	};
}

function row(check: RepoCheck, result: RepoCheckResult): CheckRow {
	const { id, title } = check;
	if ("skip" in result) return { id, title, status: "skip", detail: result.skip, problems: [] };
	// What is there and not declared is only said, never a failure: `info` notes ride on the detail.
	const note = result.info && result.info.length > 0 ? `; info: ${result.info.join("; ")}` : "";
	if (result.problems.length > 0) {
		return {
			id,
			title,
			status: "fail",
			detail: `${result.problems.length} problem(s)${note}`,
			problems: result.problems,
		};
	}
	return { id, title, status: "ok", detail: `${result.checked} of ${result.checked} match${note}`, problems: [] };
}
