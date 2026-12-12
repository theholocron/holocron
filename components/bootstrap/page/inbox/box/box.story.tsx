import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { http, HttpResponse } from "msw";
import { expect, spyOn, waitFor, within } from "storybook/test";

import Storage from "../../../src/storage/index";
import { mockTasks } from "../tasks/task-list.mock";
import { Inbox } from "./box";

const meta = {
	beforeEach: () => {
		window.sessionStorage.clear();
	},
	component: Inbox,
	decorators: [
		(Story) => (
			<Storage.Provider conf={{ id: "inbox-story", name: "Inbox story" }}>
				<Story />
			</Storage.Provider>
		),
	],
	parameters: {
		msw: {
			handlers: [http.get("/tasks", () => HttpResponse.json({ tasks: mockTasks }))],
		},
	},
	title: "Inbox",
} satisfies Meta<typeof Inbox>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Loads the tasks and marks the user as signed in. */
export const Default = {
	play: async ({ canvas }) => {
		await expect(await canvas.findAllByRole("listitem")).toHaveLength(6);
		await expect(await canvas.findByText("Taskbox")).toBeInTheDocument();
	},
} satisfies Story;

/** A message instead of the tasks when something went wrong. */
export const Error = {
	args: {
		error: "Something",
	},
	play: async ({ canvas }) => {
		await expect(await canvas.findByRole("alert")).toHaveTextContent("Something went wrong");
	},
} satisfies Story;

/** A message when there are no tasks. */
export const Empty = {
	parameters: {
		msw: {
			handlers: [http.get("/tasks", () => HttpResponse.json({ tasks: [] }))],
		},
	},
	play: async ({ canvas }) => {
		await expect(await canvas.findByText("You have no tasks")).toBeInTheDocument();
	},
} satisfies Story;

/** Shows no tasks, and logs, when the request fails. */
export const LoadFails = {
	beforeEach: () => {
		spyOn(console, "error").mockImplementation(() => {});
	},
	parameters: {
		msw: {
			handlers: [http.get("/tasks", () => new HttpResponse(null, { status: 500 }))],
		},
	},
	play: async ({ canvas }) => {
		await expect(await canvas.findByText("You have no tasks")).toBeInTheDocument();
		await waitFor(() => expect(console.error).toHaveBeenCalled());
	},
} satisfies Story;

/** Pins a task, and unpins it. */
export const PinTask = {
	play: async ({ canvas, userEvent }) => {
		const itemToPin = await canvas.findByRole("listitem", { name: "task-4" });

		await userEvent.click(within(itemToPin).getByRole("button", { name: "pin" }));
		const unpinButton = await within(itemToPin).findByRole("button", { name: "unpin" });
		await expect(unpinButton).toBeInTheDocument();
		// A pinned task moves to the top
		await expect(canvas.getAllByRole("listitem")[0]).toHaveAccessibleName("task-4");

		await userEvent.click(unpinButton);
		await expect(await within(itemToPin).findByRole("button", { name: "pin" })).toBeInTheDocument();
	},
} satisfies Story;

/** Archives a task, and moves it back to the inbox. */
export const ArchiveTask = {
	play: async ({ canvas, userEvent }) => {
		const itemToArchive = await canvas.findByRole("listitem", { name: "task-2" });
		const checkbox = within(itemToArchive).getByRole("checkbox", { name: "archiveTask-2" });

		await userEvent.click(checkbox);
		await waitFor(() => expect(checkbox).toBeChecked());
		// An archived task cannot be pinned
		await expect(within(itemToArchive).queryByRole("button", { name: "pin" })).not.toBeInTheDocument();

		await userEvent.click(checkbox);
		await waitFor(() => expect(checkbox).not.toBeChecked());
	},
} satisfies Story;

/** Edits a task's title. */
export const EditTask = {
	play: async ({ canvas, userEvent }) => {
		const itemToEdit = await canvas.findByRole("listitem", { name: "task-5" });
		const taskInput = within(itemToEdit).getByRole("textbox");

		await userEvent.type(taskInput, " and disabled state");
		await expect(taskInput).toHaveValue("Fix bug in input error state and disabled state");
	},
} satisfies Story;

/** Deletes a task. */
export const DeleteTask = {
	play: async ({ canvas, userEvent }) => {
		const itemToDelete = await canvas.findByRole("listitem", { name: "task-1" });

		await userEvent.click(within(itemToDelete).getByRole("button", { name: "delete" }));
		await waitFor(() => expect(canvas.getAllByRole("listitem")).toHaveLength(5));
	},
} satisfies Story;
