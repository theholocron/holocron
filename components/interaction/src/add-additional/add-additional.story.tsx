import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { Input } from "tamagui";

import { AddAdditional } from "./add-additional";

const meta = {
	argTypes: {
		alignItems: { control: { type: "select" }, options: ["flex-start", "center", "flex-end", "stretch"] },
		children: { description: "Renders the content of one row from its id" },
	},
	args: {
		children: (id: number) => (
			<div data-testid={`row-${id}`} style={{ flex: 1 }}>
				Row {id}
			</div>
		),
		"data-testid": "list",
	},
	component: AddAdditional,
	title: "Interactions/AddAdditional",
} satisfies Meta<typeof AddAdditional>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Starts with one row; the Add button appends one and each row's button removes it. */
export const Default = {
	play: async ({ canvas, step, userEvent }) => {
		await step("starts with one row", async () => {
			await expect(canvas.getByTestId("row-0")).toBeInTheDocument();
			await expect(canvas.getAllByRole("button", { name: "Remove" })).toHaveLength(1);
		});

		await step("adds a row", async () => {
			await userEvent.click(canvas.getByRole("button", { name: "Add" }));

			await expect(canvas.getAllByTestId(/^row-/)).toHaveLength(2);
			await expect(canvas.getByTestId("row-1")).toBeInTheDocument();
		});

		await step("removes the first row only", async () => {
			await userEvent.click(within(canvas.getByTestId("list-delete-0")).getByRole("button", { name: "Remove" }));

			await expect(canvas.queryByTestId("row-0")).not.toBeInTheDocument();
			await expect(canvas.getByTestId("row-1")).toBeInTheDocument();
		});
	},
} satisfies Story;

/** Ids are never reused: a row added after a removal gets a new id. */
export const IdsAreNeverReused = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Remove" }));
		await expect(canvas.queryByTestId("row-0")).not.toBeInTheDocument();

		await userEvent.click(canvas.getByRole("button", { name: "Add" }));
		await expect(canvas.queryByTestId("row-0")).not.toBeInTheDocument();
		await expect(canvas.getByTestId("row-1")).toBeInTheDocument();
	},
} satisfies Story;

/** Removing every row leaves the Add button, which still works. */
export const RemoveAllRows = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Remove" }));

		await expect(canvas.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
		await expect(canvas.getByRole("button", { name: "Add" })).toBeInTheDocument();

		await userEvent.click(canvas.getByRole("button", { name: "Add" }));
		await expect(canvas.getByTestId("row-1")).toBeInTheDocument();
	},
} satisfies Story;

/** A row keeps its own state (here, what was typed) when another row is removed. */
export const KeepsRowState = {
	args: {
		children: (id: number) => <Input aria-label={`Name ${id}`} flex={1} />,
	},
	play: async ({ canvas, userEvent }) => {
		await userEvent.type(canvas.getByRole("textbox", { name: "Name 0" }), "Leia");
		await userEvent.click(canvas.getByRole("button", { name: "Add" }));
		await userEvent.type(canvas.getByRole("textbox", { name: "Name 1" }), "Han");

		await userEvent.click(canvas.getAllByRole("button", { name: "Remove" })[0]!);

		await expect(canvas.queryByRole("textbox", { name: "Name 0" })).not.toBeInTheDocument();
		await expect(canvas.getByRole("textbox", { name: "Name 1" })).toHaveValue("Han");
	},
} satisfies Story;

/** Everything works from the keyboard: `Tab` to a button, `Enter` or `Space` to press it. */
export const Keyboard = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.tab();
		await expect(canvas.getByRole("button", { name: "Remove" })).toHaveFocus();

		await userEvent.tab();
		await expect(canvas.getByRole("button", { name: "Add" })).toHaveFocus();

		await userEvent.keyboard("{Enter}");
		await expect(canvas.getByTestId("row-1")).toBeInTheDocument();

		await userEvent.keyboard(" ");
		await expect(canvas.getByTestId("row-2")).toBeInTheDocument();
	},
} satisfies Story;

/** `alignItems` lines the row's content up against the remove button. The default is `"flex-end"`. */
export const Aligned = {
	args: { alignItems: "center" },
	play: async ({ canvas }) => {
		await expect(canvas.getByTestId("list-delete-0")).toHaveStyle({ alignItems: "center" });
	},
} satisfies Story;

/** Without a test id, nothing is named after it. */
export const WithoutTestId = {
	args: { "data-testid": undefined },
	play: async ({ canvas }) => {
		await expect(canvas.queryByTestId("list")).not.toBeInTheDocument();
		await expect(canvas.getByTestId("row-0").parentElement).not.toHaveAttribute("data-testid");
	},
} satisfies Story;
