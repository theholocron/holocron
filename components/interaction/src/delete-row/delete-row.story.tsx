import type { Meta, StoryObj } from "@storybook/react-vite";
import * as React from "react";
import { expect, fn, within } from "storybook/test";

import { DeleteRow } from "./index";

const meta = {
	argTypes: {
		children: { description: "An element to be removed" },
		iconSize: { control: { type: "number" }, description: "The size in pixels of the trash icon" },
		id: { description: "A unique identifier handed to `onRemove`" },
		label: { description: "The accessible name of the remove button" },
		onRemove: { action: "onRemove", description: "Function to call with the id to remove" },
	},
	args: {
		children: "A row of stuff",
		id: 1,
		onRemove: fn(),
	},
	component: DeleteRow,
	parameters: {
		controls: { exclude: ["alignItems", "gap", "flexWrap"] },
	},
	title: "Interactions/DeleteRow",
} satisfies Meta<typeof DeleteRow>;
export default meta;

type Story = StoryObj<typeof meta>;

/** The row with its remove button. Clicking the button hands the row's id to `onRemove`. */
export const Default = {
	play: async ({ args, canvas, userEvent }) => {
		await expect(canvas.getByText("A row of stuff")).toBeInTheDocument();

		await userEvent.click(canvas.getByRole("button", { name: "Remove" }));

		await expect(args.onRemove).toHaveBeenCalledOnce();
		await expect(args.onRemove).toHaveBeenCalledWith(1);
	},
} satisfies Story;

/** The layout props of the row (`alignItems`, `gap`, `flexWrap`) are Tamagui's `XStack` props. */
export const Layout = {
	args: { alignItems: "center", gap: 20, flexWrap: "nowrap" },
	play: async ({ canvas }) => {
		const row = canvas.getByText("A row of stuff");
		await expect(row).toHaveStyle({ alignItems: "center", flexWrap: "nowrap" });
	},
} satisfies Story;

/** Name the button after what it removes, so several rows are told apart by assistive technology. */
export const CustomLabel = {
	args: { label: "Remove the contact Leia" },
	play: async ({ args, canvas, userEvent }) => {
		await expect(canvas.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();

		await userEvent.click(canvas.getByRole("button", { name: "Remove the contact Leia" }));
		await expect(args.onRemove).toHaveBeenCalledWith(1);
	},
} satisfies Story;

/** The icon is sized with `iconSize`. */
export const LargeIcon = {
	args: { iconSize: 32 },
	play: async ({ canvas }) => {
		const icon = canvas.getByRole("button", { name: "Remove" }).querySelector("svg");
		await expect(icon).toHaveAttribute("width", "32");
		await expect(icon).toHaveAttribute("aria-hidden", "true");
	},
} satisfies Story;

/** The button is reachable with `Tab` and activated with `Enter` and with `Space`. */
export const Keyboard = {
	play: async ({ args, canvas, userEvent }) => {
		await userEvent.tab();
		await expect(canvas.getByRole("button", { name: "Remove" })).toHaveFocus();

		await userEvent.keyboard("{Enter}");
		await expect(args.onRemove).toHaveBeenCalledTimes(1);

		await userEvent.keyboard(" ");
		await expect(args.onRemove).toHaveBeenCalledTimes(2);
		await expect(args.onRemove).toHaveBeenLastCalledWith(1);
	},
} satisfies Story;

/** The parent owns the list: each row's button removes that row only. */
export const InAList = {
	args: { alignItems: "flex-end", gap: 20, flexWrap: "nowrap" },
	render: (args) => {
		const [rows, setRows] = React.useState([
			{ id: 1, text: "Row 1" },
			{ id: 2, text: "Row 2" },
			{ id: 3, text: "Row 3" },
		]);

		return (
			<React.Fragment>
				{rows.map((row) => (
					<DeleteRow
						{...args}
						data-testid={`row-${row.id}`}
						id={row.id}
						key={row.id}
						label={`Remove ${row.text}`}
						onRemove={(id) => setRows((current) => current.filter((r) => r.id !== id))}
					>
						{row.text}
					</DeleteRow>
				))}
			</React.Fragment>
		);
	},
	play: async ({ canvas, userEvent }) => {
		await expect(canvas.getAllByRole("button")).toHaveLength(3);

		await userEvent.click(within(canvas.getByTestId("row-2")).getByRole("button"));

		await expect(canvas.queryByText("Row 2")).not.toBeInTheDocument();
		await expect(canvas.getByText("Row 1")).toBeInTheDocument();
		await expect(canvas.getByText("Row 3")).toBeInTheDocument();
		await expect(canvas.getAllByRole("button")).toHaveLength(2);
	},
} satisfies Story;
