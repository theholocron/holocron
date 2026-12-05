import { http, HttpResponse } from "msw";

import { Default as TaskListDefault } from "./task-list.story";

export const taskListHandler = http.get("/tasks", () => HttpResponse.json({ tasks: TaskListDefault.args.tasks }));
export const taskListErrorHandler = http.get("/tasks", () =>
	HttpResponse.json({ message: "The tasks could not be loaded" }, { status: 500 })
);

export const handlers = [taskListHandler];
