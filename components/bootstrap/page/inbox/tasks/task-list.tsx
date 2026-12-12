import { H1, Text, XStack, YStack } from "tamagui";

import { Task, type TaskProps } from "./task";
import { pinnedFirst } from "./task.utils";
import { type ITask } from "./use-tasks";

/** Props for {@link TaskList}. */
export interface TaskListProps {
	loading?: boolean;
	tasks: ITask[];
	onTogglePinTask: TaskProps["onTogglePinTask"];
	onArchiveTask: TaskProps["onArchiveTask"];
	onEditTitle: TaskProps["onEditTitle"];
	onDeleteTask: TaskProps["onDeleteTask"];
}

/**
 * A list of tasks, pinned ones first. While `loading` it shows placeholders; with no tasks it says so.
 *
 * Accessibility: the list is `role="list"` named "tasks" and is `aria-busy` while loading; the empty message has the
 * `status` role.
 */
export function TaskList(props: TaskListProps) {
	const { loading = false, tasks, onTogglePinTask, onArchiveTask, onEditTitle, onDeleteTask } = props;

	const events = {
		onTogglePinTask,
		onArchiveTask,
		onEditTitle,
		onDeleteTask,
	};

	const LoadingRow = (
		<XStack alignItems="center" gap="xl" justifyContent="space-between" marginBlock={10} role="listitem">
			<YStack backgroundColor="backgroundPress" borderRadius="sm" height={20} marginLeft={10} width={20} />
			<YStack backgroundColor="backgroundPress" borderRadius="sm" flex={1} height={32} />
			<YStack backgroundColor="backgroundPress" borderRadius="sm" height={28} width={28} />
			<YStack backgroundColor="backgroundPress" borderRadius="sm" height={28} marginRight={10} width={28} />
		</XStack>
	);

	if (loading) {
		return (
			<div data-testid="loading" role="list" aria-label="tasks" aria-busy="true">
				{LoadingRow}
				{LoadingRow}
				{LoadingRow}
				{LoadingRow}
				{LoadingRow}
				{LoadingRow}
			</div>
		);
	}

	if (tasks.length === 0) {
		return (
			<YStack marginBlock={40} marginInline="auto" maxWidth={420} role="status" width="100%">
				<YStack borderColor="borderColor" borderRadius="md" borderWidth={1} gap={5} marginTop={30} padding={30}>
					<H1 textAlign="center">You have no tasks</H1>
					<Text fontSize={14} opacity={0.6} textAlign="center">
						Sit back and relax
					</Text>
				</YStack>
			</YStack>
		);
	}

	return (
		<div data-testid="success" key={"success"} role="list" aria-label="tasks">
			{pinnedFirst(tasks).map((task) => (
				<Task key={task.id} task={task} {...events} />
			))}
		</div>
	);
}
