import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, findByRole, within } from "storybook/test";

import { taskListErrorHandler, taskListHandler, taskListLoadingHandler } from "../tasks/handlers";
import { Inbox } from "./inbox";

const meta = {
	component: Inbox,
	title: "Inbox",
} satisfies Meta<typeof Inbox>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default = {
	parameters: {
		msw: {
			handlers: [taskListHandler],
		},
	},
} satisfies Story;

export const Error = {
	parameters: {
		msw: {
			handlers: [taskListErrorHandler],
		},
	},
	play: async ({ canvas }) => {
		// A failed request shows the error page, not an empty inbox.
		await expect(await canvas.findByText("Something went wrong")).toBeInTheDocument();
	},
} satisfies Story;

export const Loading = {
	parameters: {
		msw: {
			handlers: [taskListLoadingHandler],
		},
	},
	play: async ({ canvas }) => {
		// While the request is pending the list shows its loading rows, not "You have no tasks".
		await expect(await canvas.findByTestId("loading")).toBeInTheDocument();
		await expect(canvas.queryByText("You have no tasks")).not.toBeInTheDocument();
	},
} satisfies Story;

export const PinTask = {
	parameters: {
		...Default.parameters,
	},
	play: async ({ canvas, userEvent }) => {
		const getTask = (id: string) => canvas.findByRole("listitem", { name: id });

		const itemToPin = await getTask("task-4");
		// Find the pin button
		const pinButton = await findByRole(itemToPin, "button", { name: "pin" });
		// Click the pin button
		await userEvent.click(pinButton);
		// Check that the pin button is now a unpin button
		const unpinButton = within(itemToPin).getByRole("button", {
			name: "unpin",
		});
		await expect(unpinButton).toBeInTheDocument();
	},
} satisfies Story;

export const ArchiveTask = {
	parameters: {
		...Default.parameters,
	},
	play: async ({ canvas, userEvent }) => {
		const getTask = (id: string) => canvas.findByRole("listitem", { name: id });

		const itemToArchive = await getTask("task-2");
		const archiveButton = await findByRole(itemToArchive, "button", {
			name: "archiveButton-2",
		});
		await userEvent.click(archiveButton);
	},
} satisfies Story;

export const EditTask = {
	parameters: {
		...Default.parameters,
	},
	play: async ({ canvas, userEvent }) => {
		const getTask = (id: string) => canvas.findByRole("listitem", { name: id });

		const itemToEdit = await getTask("task-5");
		const taskInput = await findByRole(itemToEdit, "textbox");
		if (taskInput instanceof HTMLInputElement || taskInput instanceof HTMLTextAreaElement) {
			await userEvent.type(taskInput, " and disabled state");
			await expect(taskInput.value).toBe("Fix bug in input error state and disabled state");
		}
	},
} satisfies Story;

export const DeleteTask = {
	parameters: {
		...Default.parameters,
	},
	play: async ({ canvas, userEvent }) => {
		const getTask = (id: string) => canvas.findByRole("listitem", { name: id });

		const itemToDelete = await getTask("task-1");
		const deleteButton = await findByRole(itemToDelete, "button", {
			name: "delete",
		});

		// Click the pin button
		await userEvent.click(deleteButton);
		await expect(canvas.getAllByRole("listitem").length).toBe(5);
	},
} satisfies Story;
