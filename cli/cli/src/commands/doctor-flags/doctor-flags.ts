/**
 * `holocron doctor flags` — compare the flags each app declares with what the `flags` provider holds. Read-only.
 *
 * One row per declared flag: missing at the provider, a different type, allowed values or description, and a current
 * value that is not one of the allowed values (a failure). A flag the provider holds and the config does not declare is
 * a skipped row. A current value that differs from the starting value is **not** a row: people switch values in the
 * dashboard. A token that cannot read the flags is one failing row that names the likely cause and never the token.
 */

import {
	type CheckRow,
	describeError,
	printCheckRows,
	printCheckSummary,
	summariseChecks,
} from "@theholocron/kyber/ui";

import { allowedFlagValues, hasFlagValue, showFlagValue } from "../../flags/flag-values/index.js";
import { planFlagSync } from "../../flags/plan-flag-sync/index.js";
import { getLogger } from "../../observability/logger/index.js";
import { appsWithFlags, openFlags } from "../flags-target/index.js";
import type { DoctorFlagsReport, RunDoctorFlagsInput } from "./doctor-flags.type.js";

const skip = (detail: string): CheckRow => ({ id: "flags", title: "flags", status: "skip", detail, problems: [] });

/** What to say when the provider refused the read. */
function accessAdvice(error: unknown): string {
	const status = (error as { status?: number }).status;
	return status === 401 || status === 403
		? `the token was refused (${status}): check that it belongs to the team that owns the project, that the provider's flags feature is switched on for it, and that it may read flags`
		: describeError(error);
}

export async function runDoctorFlags(input: RunDoctorFlagsInput): Promise<DoctorFlagsReport> {
	/* v8 ignore next -- the console is only used outside tests, which inject `print` */
	const print = input.print ?? ((line: string) => console.log(line));
	/* v8 ignore next -- a default or a case the callers never leave out */
	const logger = input.logger ?? getLogger();
	const apps = appsWithFlags(input.loaded);

	let rows: CheckRow[];
	if (input.loaded.resolved.providers.flags === undefined) {
		rows = [skip("no `flags` provider is configured in holocron.config.ts")];
	} else if (apps.length === 0) {
		rows = [skip("no app declares `flags`")];
	} else {
		const opened = await openFlags({
			loaded: input.loaded,
			context: input.context,
			command: "doctor flags",
			/* v8 ignore next -- a default or a case the callers never leave out */
			...(input.loader ? { loader: input.loader } : {}),
		});
		if (!opened.flags) {
			/* v8 ignore next -- a default or a case the callers never leave out */
			rows = [skip(opened.reason ?? "the `flags` provider did not load")];
		} else {
			const flags = opened.flags;
			rows = [];
			for (const app of apps) {
				let held;
				try {
					held = await flags.listFlags(app.name);
				} catch (error) {
					rows.push({
						id: app.name,
						title: app.name,
						status: "fail",
						detail: "could not read the flags",
						problems: [accessAdvice(error)],
					});
					continue;
				}
				/* v8 ignore next -- a default or a case the callers never leave out */
				const declared = app.flags ?? [];
				for (const action of planFlagSync({ declared, held, environments: flags.environments() })) {
					const title = `${app.name}/${action.key}`;
					const row = (status: CheckRow["status"], detail: string, problems: string[] = []): CheckRow => ({
						id: title,
						title,
						status,
						detail,
						problems,
					});
					if (action.kind === "create") {
						rows.push(row("fail", "missing at the provider", ["run `holocron sync flags` to make it"]));
					} else if (action.kind === "update") {
						rows.push(
							row("fail", "differs from the config", [`${action.summary}; run \`holocron sync flags\``])
						);
					} else if (action.kind === "fail") {
						rows.push(row("fail", action.message));
					} else if (action.kind === "info") {
						rows.push(row("skip", action.message));
					} else {
						const flag = declared.find((f) => f.key === action.key);
						const live = held.find((f) => f.key === action.key);
						/* v8 ignore next -- a default or a case the callers never leave out */
						const allowed = flag ? allowedFlagValues(flag) : [];
						/* v8 ignore next -- a default or a case the callers never leave out */
						const outside = Object.entries(live?.current ?? {}).filter(
							([, value]) => !hasFlagValue(allowed, value)
						);
						rows.push(
							outside.length > 0
								? row(
										"fail",
										"serves a value the config does not allow",
										outside.map(
											([environment, value]) => `${environment} serves ${showFlagValue(value)}`
										)
									)
								: row("ok", "matches the config")
						);
					}
				}
			}
		}
	}

	printCheckRows(rows, print);
	const summary = summariseChecks(rows);
	printCheckSummary(summary, print);
	const status = summary.fail > 0 ? "fail" : summary.ok === 0 ? "skip" : "ok";
	logger.info({ ...summary, status }, "doctor flags");
	return {
		status,
		rows,
		summary,
		...(status === "skip" ? { reason: rows.map((r) => r.detail).join("; ") } : {}),
	};
}
