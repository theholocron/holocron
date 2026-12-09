/**
 * `@theholocron/astromech/config` — the config surface, kept in a
 * zero-runtime-dep entry so `astromech.config.ts` and `@theholocron/cli`
 * can import it without pulling the task runner.
 */

export { coerceTasks } from "./coerce-tasks/index.js";
export { defineConfig } from "./define/index.js";
export type { TasksInput } from "./load/index.js";
export { loadTasksConfig } from "./load/index.js";
export { releaseGroups } from "./release-groups/index.js";
export type {
	CiAggregatePoster,
	CiConfig,
	CiPin,
	CircleciConfig,
	CircleciMode,
	TaskConfigItem,
	TaskEntry,
	TasksConfig,
} from "./schema/index.js";
export { normalizeTaskEntry } from "./schema/index.js";
