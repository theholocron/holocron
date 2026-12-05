import { resolveTaskName } from "../resolve-task-name/index.js";

/** `true` when a manifest name stands for the given flat id. */
export function isTask(name: string, id: string): boolean {
	return resolveTaskName(name) === id;
}
