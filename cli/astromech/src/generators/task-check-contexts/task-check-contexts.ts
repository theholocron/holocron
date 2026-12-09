/**
 * `taskCheckContexts(config)` — the per-task check contexts of the task manifest. Every `required: true` task
 * contributes its {@link WORKFLOW_CHECK_CONTEXTS} entry; `config.extraRequiredChecks` adds contexts not backed by a
 * task (codecov, hand-written workflows).
 *
 * This is what the `ci` aggregate waits on (`aggregateChecks`); a ruleset lists it only in a repo that does not host
 * the aggregate yet (see `requiredChecks`). Policy-free — it only knows the manifest.
 *
 * `statusContexts` are the commit statuses a coverage provider reports (`Coverage.statusContexts()`): the ones it marks
 * `required` follow the extras, so a repo need not spell them in `extraRequiredChecks`. Left out, nothing is added.
 */

import { normalizeTaskEntry, type TasksConfig } from "../../config/schema/index.js";
import { CI_ORDER } from "../../registry/index.js";
import { isTask, workflowKey } from "../../vocabulary/index.js";
import { SENTINEL_CHECK_CONTEXTS, WORKFLOW_CHECK_CONTEXTS } from "../github-action-thin-callers/index.js";
import type { StatusContext } from "./task-check-contexts.type.js";

/** Ordered (task contexts in {@link CI_ORDER}, then extras), de-duplicated. */
export function taskCheckContexts(config: TasksConfig, statusContexts?: readonly StatusContext[]): string[] {
	const entries = (config.tasks ?? []).map(normalizeTaskEntry);
	const seen = new Set<string>();
	const out: string[] = [];

	for (const id of CI_ORDER) {
		const entry = entries.find((e) => e.required === true && isTask(e.name, id));
		const key = workflowKey(id);
		// A task Sentinel runs is named by Sentinel where that differs from the Actions job, or the required check never posts.
		const sentinelContext = entry?.sentinel === true ? SENTINEL_CHECK_CONTEXTS[key] : undefined;
		// `format` has no workflow of its own: its check is a step of `lint:code`, so it adds that context (de-duplicated).
		const context = entry ? (sentinelContext ?? WORKFLOW_CHECK_CONTEXTS[key]) : undefined;
		if (context && !seen.has(context)) {
			seen.add(context);
			out.push(context);
		}
	}

	const supplied = (statusContexts ?? []).filter((status) => status.required).map((status) => status.name);
	for (const context of [...(config.extraRequiredChecks ?? []), ...supplied]) {
		if (!seen.has(context)) {
			seen.add(context);
			out.push(context);
		}
	}

	return out;
}
