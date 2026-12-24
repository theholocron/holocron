import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { mockTasks } from "./task-list.mock";
import { reducer, type TaskAction, useTasks } from "./use-tasks";

const tasks = mockTasks.slice(0, 3);

describe("reducer", () => {
	it("replaces the tasks", () => {
		expect(reducer(tasks, { type: "UPDATE_TASKS", tasks: [tasks[0]!] })).toEqual([tasks[0]]);
	});

	it.each([
		["ARCHIVE_TASK", "TASK_ARCHIVED"],
		["PIN_TASK", "TASK_PINNED"],
		["INBOX_TASK", "TASK_INBOX"],
	] as const)("%s sets the state of that task only", (type, state) => {
		const result = reducer(tasks, { type, id: "2" });

		expect(result[1]!.state).toBe(state);
		expect(result[0]).toBe(tasks[0]);
		expect(result[2]).toBe(tasks[2]);
	});

	it("edits a title", () => {
		expect(reducer(tasks, { type: "EDIT_TITLE", id: "1", title: "New" })[0]!.title).toBe("New");
	});

	it("deletes a task", () => {
		expect(reducer(tasks, { type: "DELETE_TASK", id: "1" }).map((task) => task.id)).toEqual(["2", "3"]);
	});

	it("ignores an unknown action", () => {
		expect(reducer(tasks, { type: "NOPE" } as unknown as TaskAction)).toBe(tasks);
	});
});

describe("useTasks", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it("loads the tasks", async () => {
		vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ tasks }))));

		const { result } = renderHook(() => useTasks());

		await waitFor(() => expect(result.current[0]).toEqual(tasks));
	});

	it("logs a response that is not OK and keeps no tasks", async () => {
		vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 500 })));
		const error = vi.spyOn(console, "error").mockImplementation(() => {});

		const { result } = renderHook(() => useTasks());

		await waitFor(() => expect(error).toHaveBeenCalled());
		expect(result.current[0]).toEqual([]);
	});

	it("aborts the request on unmount and does not log the abort", async () => {
		let signal: AbortSignal | undefined;
		vi.stubGlobal(
			"fetch",
			vi.fn((_url: string, options: RequestInit) => {
				signal = options.signal ?? undefined;
				return new Promise((_resolve, reject) => {
					signal?.addEventListener("abort", () => reject(new Error("aborted")));
				});
			})
		);
		const error = vi.spyOn(console, "error").mockImplementation(() => {});

		const { unmount } = renderHook(() => useTasks());
		unmount();

		await waitFor(() => expect(signal?.aborted).toBe(true));
		expect(error).not.toHaveBeenCalled();
	});
});
