import * as React from "react";

import { useStorage } from "../../../src/";
import { useTasks } from "../tasks";
import { pinAction } from "../tasks/task.utils";
import type { ITask } from "../tasks/use-tasks";

/** Where archiving moves a task: out of the inbox, or back into it. */
export type ArchiveAction = "ARCHIVE_TASK" | "INBOX_TASK";

/**
 * The state of the inbox: records the user as signed in, loads the tasks and gives the handlers the list needs. It
 * needs a `Storage.Provider` above it.
 *
 * @returns `isLoggedIn`, the `tasks` and the handlers for archiving, pinning, editing and deleting.
 */
export function useInbox() {
	const storage = useStorage();
	const [isLoggedIn, setIsLoggedIn] = React.useState(false);
	const [tasks, dispatch] = useTasks();

	React.useEffect(() => {
		storage.sendTo("user.isLoggedIn", true);
		setIsLoggedIn(true);
	}, [storage]);

	return {
		isLoggedIn,
		tasks,
		onArchiveTask: (type: ArchiveAction, id: string) => dispatch({ type, id }),
		onDeleteTask: (id: string) => dispatch({ type: "DELETE_TASK", id }),
		onEditTitle: (title: string, id: string) => dispatch({ type: "EDIT_TITLE", id, title }),
		onTogglePinTask: (state: ITask["state"], id: string) => dispatch({ type: pinAction(state), id }),
	};
}
