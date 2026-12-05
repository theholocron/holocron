import { delay, http, HttpResponse } from "msw";

import { mockTasks } from "./task-list.mock";

export const taskListHandler = http.get("/tasks", () => HttpResponse.json({ tasks: mockTasks }));
export const taskListErrorHandler = http.get("/tasks", () =>
	HttpResponse.json({ message: "Could not load the tasks" }, { status: 500 })
);
export const taskListLoadingHandler = http.get("/tasks", async () => {
	await delay("infinite");
	return HttpResponse.json({ tasks: [] });
});

export const handlers = [taskListHandler];
