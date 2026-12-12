import type { ITask } from "./use-tasks";

/** What the checkbox of a task does: an archived task goes back to the inbox, any other is archived. */
export function archiveAction(state: ITask["state"]) {
	return state === "TASK_ARCHIVED" ? "INBOX_TASK" : "ARCHIVE_TASK";
}

/** What the star of a task does: a pinned task goes back to the inbox, any other is pinned. */
export function pinAction(state: ITask["state"]) {
	return state === "TASK_PINNED" ? "INBOX_TASK" : "PIN_TASK";
}

/** The tasks with the pinned ones first, each group in its original order. */
export function pinnedFirst(tasks: ITask[]): ITask[] {
	return [
		...tasks.filter((task) => task.state === "TASK_PINNED"),
		...tasks.filter((task) => task.state !== "TASK_PINNED"),
	];
}
