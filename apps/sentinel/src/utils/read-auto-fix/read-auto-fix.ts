import type { AutoFixTask } from "./read-auto-fix.type.js";

/** The explicit `autoFix` boolean on an entry, or `undefined` when it has none (a non-boolean is ignored). */
function explicitAutoFix(task: AutoFixTask): boolean | undefined {
	const value = task.with?.["autoFix"];
	return typeof value === "boolean" ? value : undefined;
}

/**
 * Read the auto-fix opt-out (`with: { autoFix: boolean }`) from a `tasks:` list. The setting lives on the `format`
 * task. The first `format` entry with an explicit boolean wins. A value that is not a boolean is ignored, so the result
 * is `undefined` ("not declared") and the caller keeps its default.
 */
export function readAutoFix(tasks: readonly AutoFixTask[]): boolean | undefined {
	return tasks
		.filter((task) => task.name === "format")
		.map(explicitAutoFix)
		.find((value) => value !== undefined);
}
