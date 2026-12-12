import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, fn } from "storybook/test";

import { AddRow } from "./index";

// An outlined button draws its border; a quiet one keeps it transparent.
const isOutlined = (button: HTMLElement) => getComputedStyle(button).borderTopColor !== "rgba(0, 0, 0, 0)";

const meta = {
	argTypes: {
		children: { description: "A React node to be used as the text" },
		disabled: { control: { type: "boolean" } },
		onClick: { action: "onAdd", description: "Function to call to add a new row" },
		variant: {
			control: { type: "select" },
			description: "Style variations",
			options: ["outlined", "quiet"],
		},
	},
	args: {
		onClick: fn(),
	},
	component: AddRow,
	title: "Interactions/AddRow",
} satisfies Meta<typeof AddRow>;
export default meta;

type Story = StoryObj<typeof meta>;

/** With no props but `onClick`: the label is "Add" and the variant is "outlined". */
export const Default = {
	play: async ({ args, canvas, userEvent }) => {
		const button = canvas.getByRole("button", { name: "Add" });
		await expect(isOutlined(button)).toBe(true);
		await expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");

		await userEvent.click(button);
		await expect(args.onClick).toHaveBeenCalledOnce();
	},
} satisfies Story;

/** Any text can be the label. */
export const CustomLabel = {
	args: { children: "Add a contact" },
	play: async ({ canvas }) => {
		await expect(canvas.getByRole("button", { name: "Add a contact" })).toBeInTheDocument();
	},
} satisfies Story;

/** The variant is changed with `variant`. */
export const Quiet = {
	args: { variant: "quiet" },
	play: async ({ canvas }) => {
		await expect(isOutlined(canvas.getByRole("button", { name: "Add" }))).toBe(false);
	},
} satisfies Story;

/** A disabled button does not call `onClick`, not even with the keyboard. */
export const Disabled = {
	args: { disabled: true },
	play: async ({ args, canvas, userEvent }) => {
		const button = canvas.getByRole("button", { name: "Add" });
		await expect(button).toBeDisabled();

		// A disabled button has `pointer-events: none`, so a pointer click is refused; the DOM's own click is not.
		button.click();
		await userEvent.tab();
		await userEvent.keyboard("{Enter}");

		await expect(button).not.toHaveFocus();
		await expect(args.onClick).not.toHaveBeenCalled();
	},
} satisfies Story;

/** The button is reachable with `Tab` and activated with `Enter` and with `Space`. */
export const Keyboard = {
	play: async ({ args, canvas, userEvent }) => {
		await userEvent.tab();
		await expect(canvas.getByRole("button", { name: "Add" })).toHaveFocus();

		await userEvent.keyboard("{Enter}");
		await expect(args.onClick).toHaveBeenCalledTimes(1);

		await userEvent.keyboard(" ");
		await expect(args.onClick).toHaveBeenCalledTimes(2);
	},
} satisfies Story;

/** The parent adds the rows: the button only reports the click. */
export const AddsRows = {
	args: { children: "Add one more" },
	render: (args) => {
		const [rows, setRows] = React.useState([0]);

		return (
			<React.Fragment>
				{rows.map((id) => (
					<div data-testid={`row-${id}`} key={id}>
						Row {id}
					</div>
				))}
				<AddRow {...args} marginTop={10} onClick={() => setRows((current) => [...current, current.length])} />
			</React.Fragment>
		);
	},
	play: async ({ canvas, step, userEvent }) => {
		await step("starts with one row", async () => {
			await expect(canvas.getByTestId("row-0")).toBeInTheDocument();
			await expect(canvas.queryByTestId("row-1")).not.toBeInTheDocument();
		});

		await step("adds a row for each click", async () => {
			const button = canvas.getByRole("button", { name: "Add one more" });
			await userEvent.click(button);
			await userEvent.click(button);

			await expect(canvas.getByTestId("row-1")).toBeInTheDocument();
			await expect(canvas.getByTestId("row-2")).toBeInTheDocument();
		});
	},
} satisfies Story;
