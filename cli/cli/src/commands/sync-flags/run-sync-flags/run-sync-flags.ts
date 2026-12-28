/**
 * `holocron sync flags` — make the flags each app declares, through the `flags` provider (spec `tech-feature-flags`).
 *
 * A missing flag is made with its starting values. A flag that exists gets its description and its allowed values
 * brought to the declaration and nothing else: a current value is never read as a difference, so a value switched in the
 * dashboard stays. A flag the provider holds and the config does not name is reported and left. Nothing is deleted or
 * archived. Safe to run twice: the second run finds every flag in step and changes nothing. `--dry-run` calls no method
 * that writes.
 */

import {
	type CheckRow,
	describeError,
	printCheckRows,
	printCheckSummary,
	summariseChecks,
} from "@theholocron/kyber/ui";

import { planFlagSync } from "../../../flags/plan-flag-sync/index.js";
import { getLogger } from "../../../observability/logger/index.js";
import { appsWithFlags, openFlags } from "../../flags-target/index.js";
import type { RunSyncFlagsInput, SyncFlagsReport } from "./run-sync-flags.type.js";

const skip = (detail: string): CheckRow => ({ id: "flags", title: "flags", status: "skip", detail, problems: [] });

export async function runSyncFlags(input: RunSyncFlagsInput): Promise<SyncFlagsReport> {
	/* v8 ignore next -- the console is only used outside tests, which inject `print` */
	const print = input.print ?? ((line: string) => console.log(line));
	/* v8 ignore next -- a default or a case the callers never leave out */
	const logger = input.logger ?? getLogger();
	const dryRun = input.context.dryRun === true;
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
			command: "sync flags",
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
						title: `${app.name}`,
						status: "fail",
						detail: `could not read the flags: ${describeError(error)}`,
						problems: [],
					});
					continue;
				}
				const actions = planFlagSync({
					/* v8 ignore next -- a default or a case the callers never leave out */
					declared: app.flags ?? [],
					held,
					environments: flags.environments(),
				});
				for (const action of actions) {
					const title = `${app.name}/${action.key}`;
					const row = (status: CheckRow["status"], detail: string): CheckRow => ({
						id: title,
						title,
						status,
						detail,
						problems: [],
					});
					try {
						switch (action.kind) {
							case "create":
								if (!dryRun) await flags.createFlag(app.name, action.flag);
								rows.push(
									row(
										dryRun ? "skip" : "ok",
										dryRun
											? "would make it with its starting values"
											: "made it with its starting values"
									)
								);
								break;
							case "update":
								if (!dryRun) await flags.updateDefinition(app.name, action.key, action.change);
								rows.push(
									row(
										dryRun ? "skip" : "ok",
										`${dryRun ? "would change" : "changed"}: ${action.summary}`
									)
								);
								break;
							case "ok":
								rows.push(row("ok", "in step; its current values are left as they are"));
								break;
							case "fail":
								rows.push(row("fail", action.message));
								break;
							case "info":
								rows.push(row("skip", action.message));
								break;
						}
					} catch (error) {
						rows.push(row("fail", describeError(error)));
					}
				}
			}
		}
	}

	printCheckRows(rows, print);
	const summary = summariseChecks(rows);
	printCheckSummary(summary, print);
	const status = summary.fail > 0 ? "fail" : summary.ok === 0 ? "skip" : "ok";
	logger.info({ ...summary, status, dryRun }, "sync flags");
	return { status, rows, summary };
}
