import { TASKS } from "../../registry/index.js";
import { WORKFLOW_ONLY_TASKS } from "../known-tasks/index.js";

/** A flat id: a registry task, or a workflow-only id (`label`). */
function isFlatId(name: string): boolean {
	return TASKS[name] !== undefined || WORKFLOW_ONLY_TASKS.includes(name);
}

/**
 * The flat id a name written in a manifest, a script or on the command line stands for: a flat id stands for itself,
 * and so does its hyphen compound in the script spelling (`deploy:preview` is `deploy-preview`). Anything else,
 * including a suite name and an old dotted name, stands for no task (`undefined`).
 */
export function resolveTaskName(name: string): string | undefined {
	if (isFlatId(name)) return name;
	// `deploy:preview` is the script spelling of the id `deploy-preview`.
	const hyphenated = name.replace(":", "-");
	return isFlatId(hyphenated) ? hyphenated : undefined;
}
