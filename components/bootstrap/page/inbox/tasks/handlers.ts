import { http, HttpResponse } from "msw";

import { mockTasks } from "./task-list.mock";

export const taskListHandler = http.get("/tasks", () => HttpResponse.json({ tasks: mockTasks }));

export const handlers = [taskListHandler];
