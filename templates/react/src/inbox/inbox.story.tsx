import type { Meta, StoryObj } from "@storybook/react-vite";
import { http, HttpResponse } from "msw";
import { expect, findByRole, within } from "storybook/test";

import { taskListErrorHandler, taskListHandler } from "../tasks/handlers";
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
	play: async ({ canvas }) => {
		const heading = await canvas.findByRole("heading", { name: "Taskbox" });
		await expect(heading).toBeInTheDocument();

		const tasks = await canvas.findAllByRole("listitem");
		await expect(tasks).toHaveLength(6);
	},
} satisfies Story;

export const Error = {
	args: {
		error: "Something",
	},
	parameters: {
		msw: {
			handlers: [taskListErrorHandler],
		},
	},
	play: async ({ canvas }) => {
		await expect(canvas.getByText("Oh no!")).toBeInTheDocument();
		await expect(canvas.getByText("Something went wrong")).toBeInTheDocument();
		await expect(canvas.queryByRole("listitem")).not.toBeInTheDocument();
	},
} satisfies Story;

export const LoadFails = {
	parameters: {
		msw: {
			handlers: [taskListErrorHandler],
		},
	},
	play: async ({ canvas }) => {
		await expect(await canvas.findByText("Something went wrong")).toBeInTheDocument();
		await expect(canvas.queryByTestId("empty")).not.toBeInTheDocument();
	},
} satisfies Story;

export const InvalidResponse = {
	parameters: {
		msw: {
			handlers: [http.get("/tasks", () => HttpResponse.json([]))],
		},
	},
	play: async ({ canvas }) => {
		await expect(await canvas.findByText("Something went wrong")).toBeInTheDocument();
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
		await expect(pinButton).toBeInTheDocument();
		// Click the pin button
		await userEvent.click(pinButton);
		// Check that the pin button is now a unpin button
		const unpinButton = within(itemToPin).getByRole("button", {
			name: "unpin",
		});
		await expect(unpinButton).toBeInTheDocument();
	},
} satisfies Story;

export const UnpinTask = {
	parameters: {
		...Default.parameters,
	},
	play: async ({ canvas, userEvent }) => {
		const getTask = (id: string) => canvas.findByRole("listitem", { name: id });

		const itemToPin = await getTask("task-4");
		await userEvent.click(await findByRole(itemToPin, "button", { name: "pin" }));

		const unpinButton = within(itemToPin).getByRole("button", { name: "unpin" });
		await userEvent.click(unpinButton);

		const pinButton = within(itemToPin).getByRole("button", { name: "pin" });
		await expect(pinButton).toBeInTheDocument();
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

export const ArchiveTaskWithKeyboard = {
	parameters: {
		...Default.parameters,
	},
	play: async ({ canvas, userEvent }) => {
		const item = await canvas.findByRole("listitem", { name: "task-2" });
		const archiveButton = await findByRole(item, "button", { name: "archiveButton-2" });

		archiveButton.focus();
		await expect(archiveButton).toHaveFocus();
		await userEvent.keyboard("{Enter}");

		// An archived task has no pin button
		await expect(within(item).queryByRole("button", { name: "pin" })).not.toBeInTheDocument();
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
