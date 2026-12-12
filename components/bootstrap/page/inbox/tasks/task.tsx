import { IconCheck, IconStar, IconTrash } from "@tabler/icons-react";
import { Button, Checkbox, Input, XStack } from "tamagui";

import { archiveAction } from "./task.utils";
import { type ITask } from "./use-tasks";

/** Props for {@link Task}. */
export interface TaskProps {
	task: ITask;
	onArchiveTask: (archive: "ARCHIVE_TASK" | "INBOX_TASK", id: string) => void;
	onTogglePinTask: (state: "TASK_INBOX" | "TASK_PINNED" | "TASK_ARCHIVED", id: string) => void;
	onEditTitle: (title: string, id: string) => void;
	onDeleteTask: (id: string) => void;
}

/**
 * One task: a checkbox that archives it (or moves it back to the inbox), an editable title, and buttons to delete
 * and pin it (an archived task cannot be pinned).
 *
 * Accessibility: the item is named `task-<id>`, the checkbox `archiveTask-<id>`, the title input `title-<id>`, and the
 * buttons "delete", "pin" and "unpin".
 */
export function Task(props: TaskProps) {
	const {
		task: { id, title, state },
		onArchiveTask,
		onTogglePinTask,
		onEditTitle,
		onDeleteTask,
	} = props;

	return (
		<XStack alignItems="center" aria-label={`task-${id}`} gap="xl" justifyContent="space-between" role="listitem">
			<Checkbox
				aria-label={`archiveTask-${id}`}
				checked={state === "TASK_ARCHIVED"}
				id={`archiveTask-${id}`}
				marginLeft={10}
				name="checked"
				onCheckedChange={() => onArchiveTask(archiveAction(state), id)}
			>
				<Checkbox.Indicator>
					<IconCheck aria-hidden size={14} />
				</Checkbox.Indicator>
			</Checkbox>

			<Input
				aria-label={`title-${id}`}
				borderWidth={0}
				flex={1}
				name="title"
				onChange={(event) => onEditTitle(event.currentTarget.value, id)}
				placeholder="Input title"
				textOverflow="ellipsis"
				type="text"
				value={title}
			/>
			<Button
				aria-label="delete"
				circular
				icon={<IconTrash aria-hidden size={18} stroke={1.5} />}
				onClick={() => onDeleteTask(id)}
				variant="quiet"
			/>
			{state !== "TASK_ARCHIVED" && (
				<Button
					aria-label={state === "TASK_PINNED" ? "unpin" : "pin"}
					circular
					icon={<IconStar aria-hidden size={18} stroke={1.5} />}
					id={`pinTask-${id}`}
					marginRight={10}
					onClick={() => onTogglePinTask(state, id)}
					variant="quiet"
				/>
			)}
		</XStack>
	);
}
