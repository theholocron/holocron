import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn } from "storybook/test";

import { TaskList } from "./task-list";
import { mockTasks } from "./task-list.mock";

const meta = {
	args: {
		onArchiveTask: fn(),
		onDeleteTask: fn(),
		onEditTitle: fn(),
		onTogglePinTask: fn(),
	},
	component: TaskList,
	title: "TaskList",
} satisfies Meta<typeof TaskList>;
export default meta;

type Story = StoryObj<typeof meta>;

/** The tasks in the order given. */
export const Default = {
	args: {
		tasks: mockTasks,
	},
	play: async ({ canvas }) => {
		const items = await canvas.findAllByRole("listitem");
		await expect(items).toHaveLength(6);
		await expect(items[0]).toHaveAccessibleName("task-1");
	},
} satisfies Story;

/** Pinned tasks come first. */
export const WithPinnedTasks = {
	args: {
		tasks: mockTasks.map((task) => (task.id === "4" ? { ...task, state: "TASK_PINNED" as const } : task)),
	},
	play: async ({ canvas }) => {
		const items = await canvas.findAllByRole("listitem");
		await expect(items[0]).toHaveAccessibleName("task-4");
		await expect(items[1]).toHaveAccessibleName("task-1");
	},
} satisfies Story;

/** Placeholders while the tasks load. */
export const Loading = {
	args: {
		tasks: [],
		loading: true,
	},
	play: async ({ canvas }) => {
		const list = await canvas.findByRole("list", { name: "tasks" });
		await expect(list).toHaveAttribute("aria-busy", "true");
		await expect(canvas.getAllByRole("listitem")).toHaveLength(6);
	},
} satisfies Story;

/** A message when there is nothing to do. */
export const Empty = {
	args: {
		tasks: [],
		loading: false,
	},
	play: async ({ canvas }) => {
		await expect(await canvas.findByText("You have no tasks")).toBeInTheDocument();
		await expect(canvas.queryByRole("listitem")).not.toBeInTheDocument();
	},
} satisfies Story;

/** Reports the actions of a task. */
export const ReportsActions = {
	args: {
		tasks: mockTasks.slice(0, 2),
	},
	play: async ({ args, canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("checkbox", { name: "archiveTask-2" }));
		await expect(args.onArchiveTask).toHaveBeenCalledWith("ARCHIVE_TASK", "2");
	},
} satisfies Story;
