import * as React from "react";

interface Task {
	id: string;
	title: string;
	state: "TASK_INBOX" | "TASK_PINNED" | "TASK_ARCHIVED";
	// [key: string]: any; // Allow any additional properties
}

export interface TaskResponse {
	tasks: Task[];
}

export interface TasksStatus {
	loading: boolean;
	error: string;
}

const isTaskResponse = (body: unknown): body is TaskResponse =>
	typeof body === "object" && body !== null && Array.isArray((body as { tasks?: unknown }).tasks);

async function getTasks(options: RequestInit): Promise<TaskResponse> {
	const res = await fetch("/tasks", options);
	if (!res.ok) {
		throw new Error(`Could not load the tasks (${res.status})`);
	}

	const body: unknown = await res.json();
	if (!isTaskResponse(body)) {
		throw new Error("The tasks response has no list of tasks");
	}

	return body;
}

const updateTask = (tasks: Task[], id: string, updatedTask: Partial<Task>): Task[] =>
	tasks.map((task) => (task.id === id ? { ...task, ...updatedTask } : task));

const deleteTask = (tasks: Task[], id: string): Task[] => tasks.filter((task) => task.id !== id);

export type TaskAction =
	| { type: "UPDATE_TASKS"; tasks: Task[] }
	| { type: "ARCHIVE_TASK"; id: string }
	| { type: "PIN_TASK"; id: string }
	| { type: "INBOX_TASK"; id: string }
	| { type: "DELETE_TASK"; id: string }
	| { type: "EDIT_TITLE"; id: string; title: string };

export function reducer(tasks: Task[], action: TaskAction): Task[] {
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
			// c8 ignore next
			return tasks;
	}
}

export function useTasks(): [Task[], React.Dispatch<TaskAction>, TasksStatus] {
	const [tasks, dispatch] = React.useReducer(reducer, []);
	const [status, setStatus] = React.useState<TasksStatus>({ loading: true, error: "" });

	React.useEffect(() => {
		const abortController = new AbortController();
		const signal = abortController.signal;

		getTasks({ signal })
			.then(({ tasks }) => {
				dispatch({ type: "UPDATE_TASKS", tasks });
				setStatus({ loading: false, error: "" });
			})
			.catch((error: unknown) => {
				if (!signal.aborted) {
					console.error(error);
					setStatus({
						loading: false,
						error: error instanceof Error ? error.message : "Could not load the tasks",
					});
				}
			});

		return () => {
			abortController.abort();
		};
	}, []);

	return [tasks, dispatch, status];
}
