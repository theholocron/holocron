import { act, renderHook, waitFor } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Storage } from "../../../src/";
import { useInbox } from "./use-inbox";

const wrapper = ({ children }: React.PropsWithChildren) => (
	<Storage.Provider conf={{ id: "inbox-hook", name: "Inbox hook" }}>{children}</Storage.Provider>
);

describe("useInbox", () => {
	afterEach(() => vi.unstubAllGlobals());

	it("loads the tasks and changes them", async () => {
		const tasks = [{ id: "1", state: "TASK_INBOX", title: "a" }];
		vi.stubGlobal("fetch", () => Promise.resolve(new Response(JSON.stringify({ tasks }))));

		const { result } = renderHook(() => useInbox(), { wrapper });
		await waitFor(() => expect(result.current.tasks).toHaveLength(1));
		expect(result.current.isLoggedIn).toBe(true);

		act(() => result.current.onTogglePinTask("TASK_INBOX", "1"));
		act(() => result.current.onEditTitle("b", "1"));
		expect(result.current.tasks[0]).toMatchObject({ state: "TASK_PINNED", title: "b" });

		act(() => result.current.onArchiveTask("ARCHIVE_TASK", "1"));
		expect(result.current.tasks[0]).toMatchObject({ state: "TASK_ARCHIVED" });

		act(() => result.current.onDeleteTask("1"));
		expect(result.current.tasks).toEqual([]);
	});
});
