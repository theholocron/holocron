import { normalizeTaskEntry, type TasksConfig } from "../../config/schema/index.js";
import { CI_ORDER, TASKS } from "../../registry/index.js";
import { resolveTaskName } from "../../vocabulary/index.js";
import { SENTINEL_CHECK_CONTEXTS, WORKFLOW_CHECK_CONTEXTS } from "../github-action-thin-callers/index.js";
import type { CircleciTask } from "./circleci-tasks.type.js";

/** Whether `holocron run <id>` does something here: a built-in runner or a linter group. A `local: null` task would pass doing nothing. */
function hasRunner(id: string): boolean {
	const def = TASKS[id];
	return def !== undefined && (def.local !== null || def.linterGroup !== undefined);
}

/**
 * The tasks the generated CircleCI config runs, in {@link CI_ORDER}. A task is in when it is a merge-gating task of the
 * manifest (`ci` is not `false`, it is not CI-only with `local: false`), has a runner, and has a check context to post.
 * One that Sentinel posts (`sentinel: true`) is left to Sentinel unless `circleci.tasks` names it. A task with no
 * workflow of its own joins the job of the task that hosts it. With `circleci.tasks`, only those tasks are considered.
 */
export function circleciTasks(config: Pick<TasksConfig, "tasks" | "ci">): CircleciTask[] {
	const named = config.ci?.circleci?.tasks?.map((name) => resolveTaskName(name) ?? name);
	const entries = new Map<string, ReturnType<typeof normalizeTaskEntry>>();
	for (const item of config.tasks ?? []) {
		const entry = normalizeTaskEntry(item);
		const id = resolveTaskName(entry.name);
		if (id !== undefined) entries.set(id, entry);
	}

	const wanted = (id: string): boolean => {
		const entry = entries.get(id);
		if (entry === undefined || entry.ci === false || entry.local === false || !hasRunner(id)) return false;
		if (named !== undefined) return named.includes(id);
		return entry.sentinel !== true;
	};

	const tasks: CircleciTask[] = [];
	for (const id of CI_ORDER) {
		if (!wanted(id)) continue;
		const entry = entries.get(id);
		const context = entry?.sentinel === true ? SENTINEL_CHECK_CONTEXTS[id] : undefined;
		const own = context ?? WORKFLOW_CHECK_CONTEXTS[id];
		if (own === undefined) continue;
		const hosted = CI_ORDER.filter((other) => TASKS[other]?.host === id && wanted(other));
		const check = (task: string) => (TASKS[task]?.checkArgs === undefined ? task : `${task} --check`);
		tasks.push({
			id,
			job: id.replaceAll(":", "-"),
			context: own,
			runs: [id, ...hosted.map(check)],
		});
	}
	return tasks;
}
