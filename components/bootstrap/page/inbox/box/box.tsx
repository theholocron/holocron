import { IconUserFilled } from "@tabler/icons-react";
import { H1, Text, XStack } from "tamagui";

import { TaskList } from "../tasks";
import { useInbox } from "./use-inbox";

/** Props for {@link Inbox}. */
export interface InboxProps {
	error?: string;
}

/**
 * The task inbox: loads the tasks and lets the user archive, pin, edit and delete them. It records the user as
 * signed in, so it needs a `Storage.Provider` above it. It shows a message instead of the tasks when `error` is set.
 *
 * Accessibility: the error message has the `alert` role, and the tasks are a labelled list.
 */
export function Inbox(props: InboxProps) {
	const { error = "" } = props;
	const { isLoggedIn, tasks, ...events } = useInbox();

	if (error) {
		return (
			<div className="page lists-show" role="alert">
				<div className="wrapper-message">
					<span className="icon-face-sad" />
					<p className="title-message">Oh no!</p>
					<p className="subtitle-message">Something went wrong</p>
				</div>
			</div>
		);
	}

	return (
		<div className="page lists-show">
			<XStack alignItems="center" justifyContent="space-between" paddingRight={15}>
				<H1 padding={10}>Taskbox</H1>
				<Text>{isLoggedIn && <IconUserFilled />}</Text>
			</XStack>
			<TaskList tasks={tasks} {...events} />
		</div>
	);
}
