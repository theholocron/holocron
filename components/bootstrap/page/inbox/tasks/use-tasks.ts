import * as React from "react";

/** A task. */
export interface ITask {
	id: string;
	title: string;
	state: "TASK_INBOX" | "TASK_PINNED" | "TASK_ARCHIVED";
}

/** The answer of the request for tasks. */
export interface TaskResponse {
	tasks: ITask[];
}

const getTasks = async (options: RequestInit): Promise<TaskResponse> => {
	const res = await fetch("/tasks", options);

	if (!res.ok) {
		throw new Error(`Could not load the tasks: ${res.status}`);
	}

	return (await res.json()) as TaskResponse;
};

const updateTask = (tasks: ITask[], id: string, updatedTask: Partial<ITask>): ITask[] =>
	tasks.map((task) => (task.id === id ? { ...task, ...updatedTask } : task));

const deleteTask = (tasks: ITask[], id: string): ITask[] => tasks.filter((task) => task.id !== id);

/** What can happen to the list of tasks. */
export type TaskAction =
	| { type: "UPDATE_TASKS"; tasks: ITask[] }
	| { type: "ARCHIVE_TASK"; id: string }
	| { type: "PIN_TASK"; id: string }
	| { type: "INBOX_TASK"; id: string }
	| { type: "DELETE_TASK"; id: string }
	| { type: "EDIT_TITLE"; id: string; title: string };

/** Applies a {@link TaskAction} to the tasks and returns the new list; an unknown action changes nothing. */
export function reducer(tasks: ITask[], action: TaskAction): ITask[] {
	switch (action.type) {
		case "UPDATE_TASKS":
			return action.tasks;
		case "ARCHIVE_TASK":
			return updateTask(tasks, action.id, { state: "TASK_ARCHIVED" });
		case "PIN_TASK":
			return updateTask(tasks, action.id, { state: "TASK_PINNED" });
		case "INBOX_TASK":
			return updateTask(tasks, action.id, { state: "TASK_INBOX" });
		case "DELETE_TASK":
			return deleteTask(tasks, action.id);
		case "EDIT_TITLE":
			return updateTask(tasks, action.id, { title: action.title });
		default:
			return tasks;
	}
}

/**
 * Loads the tasks from `/tasks` once, and holds them.
 *
 * @returns A tuple: the tasks and a `dispatch` function for {@link TaskAction}s. A failed request is logged and leaves
 * the list empty; the request is aborted when the component unmounts.
 */
export function useTasks(): [ITask[], React.Dispatch<TaskAction>] {
	const [tasks, dispatch] = React.useReducer(reducer, []);

	React.useEffect(() => {
		const abortController = new AbortController();
		const signal = abortController.signal;

		getTasks({ signal })
			.then(({ tasks }) => {
				dispatch({ type: "UPDATE_TASKS", tasks });
			})
			.catch((error) => {
				if (!abortController.signal.aborted) {
					console.error(error);
				}
			});

		return () => {
			abortController.abort();
		};
	}, []);

	return [tasks, dispatch];
}
