import { TASKS } from "../../registry/index.js";

/**
 * The flat ids that have a thin-caller workflow but no registry entry, because they run nowhere locally (`label`,
 * `greet`, `mark-stale`, `update-deps`, `annotate`). A manifest may list them like any task.
 */
export const WORKFLOW_ONLY_TASKS: readonly string[] = ["annotate", "greet", "label", "mark-stale", "update-deps"];

/**
 * Every task name a manifest may list: the flat ids of the registry and the workflow-only ids. What a config validator
 * checks a `tasks:` entry against.
 */
export const KNOWN_TASKS: ReadonlySet<string> = new Set([...Object.keys(TASKS), ...WORKFLOW_ONLY_TASKS]);
