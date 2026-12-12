import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { Task, type TaskProps } from "./task";

const meta = {
	args: {
		onArchiveTask: fn(),
		onDeleteTask: fn(),
		onEditTitle: fn(),
		onTogglePinTask: fn(),
	},
	component: Task,
	render: (args: TaskProps) => (
		<div role="list">
			<Task {...args} />
		</div>
	),
	title: "Task",
} satisfies Meta<typeof Task>;
export default meta;

type Story = StoryObj<typeof meta>;

/** A task in the inbox: it can be archived, pinned, edited and deleted. */
export const Default = {
	args: {
		task: {
			id: "1",
			title: "Buy milk",
			state: "TASK_INBOX",
		},
	},
	play: async ({ args, canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("checkbox", { name: "archiveTask-1" }));
		await expect(args.onArchiveTask).toHaveBeenCalledWith("ARCHIVE_TASK", "1");

		await userEvent.click(canvas.getByRole("button", { name: "pin" }));
		await expect(args.onTogglePinTask).toHaveBeenCalledWith("TASK_INBOX", "1");

		await userEvent.click(canvas.getByRole("button", { name: "delete" }));
		await expect(args.onDeleteTask).toHaveBeenCalledWith("1");

		await userEvent.type(canvas.getByRole("textbox"), "!");
		await expect(args.onEditTitle).toHaveBeenCalledWith("Buy milk!", "1");
	},
} satisfies Story;

/** A pinned task offers to unpin itself. */
export const Pinned = {
	args: {
		task: {
			id: "2",
			title: "QA dropdown",
			state: "TASK_PINNED",
		},
	},
	play: async ({ args, canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("button", { name: "unpin" }));
		await expect(args.onTogglePinTask).toHaveBeenCalledWith("TASK_PINNED", "2");
	},
} satisfies Story;

/** An archived task is checked, cannot be pinned, and the checkbox moves it back to the inbox. */
export const Archived = {
	args: {
		task: {
			id: "3",
			title: "Write schema for account menu",
			state: "TASK_ARCHIVED",
		},
	},
	play: async ({ args, canvas, userEvent }) => {
		const checkbox = await canvas.findByRole("checkbox", { name: "archiveTask-3" });
		await expect(checkbox).toBeChecked();
		await expect(canvas.queryByRole("button", { name: /pin/ })).not.toBeInTheDocument();

		await userEvent.click(checkbox);
		await expect(args.onArchiveTask).toHaveBeenCalledWith("INBOX_TASK", "3");
	},
} satisfies Story;

const longTitleString: string = `This task's name is absurdly large. In fact, I think if I keep going I might end up with content overflow. What will happen? The star that represents a pinned task could have text overlapping. The text could cut-off abruptly when it reaches the star. I hope not!`;

/** A long title is cut off instead of pushing the buttons away. */
export const LongTitle = {
	args: {
		task: {
			id: "4",
			title: longTitleString,
			state: "TASK_INBOX",
		},
	},
	play: async ({ canvas }) => {
		await expect(await canvas.findByRole("textbox")).toHaveValue(longTitleString);
		await expect(canvas.getByRole("button", { name: "delete" })).toBeVisible();
	},
} satisfies Story;
