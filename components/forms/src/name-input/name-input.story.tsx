import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";

import { NameInput } from "./index";

const meta = {
	argTypes: {
		user: {
			control: { type: "object" },
			description: "The person whose name is edited; its name is the starting value of the inputs",
		},
		index: {
			control: { type: "number" },
			description: "Optional index to identify the form instance",
		},
		onChange: {
			action: "onChange",
			description: "Called with the field, the new value and the index when an input changes",
		},
	},
	args: {
		onChange: fn(),
		user: { name: { first: "" } },
	},
	component: NameInput,
	title: "Forms/NameInput",
} satisfies Meta<typeof NameInput>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
	args: { index: 0 },
	play: async ({ args, canvas, userEvent }) => {
		const firstNameInput = canvas.getByLabelText("First Name");
		const lastNameInput = canvas.getByLabelText("Last Name");

		await userEvent.type(firstNameInput, "John");
		await userEvent.type(lastNameInput, "Doe");

		await expect(firstNameInput).toHaveValue("John");
		await expect(lastNameInput).toHaveValue("Doe");
		await expect(args.onChange).toHaveBeenCalledWith("name.first", "John", 0);
		await expect(args.onChange).toHaveBeenLastCalledWith("name.last", "Doe", 0);
	},
};

export const Prefilled: Story = {
	args: { user: { name: { first: "Leia", last: "Organa" } } },
	play: async ({ canvas }) => {
		await expect(canvas.getByLabelText("First Name")).toHaveValue("Leia");
		await expect(canvas.getByLabelText("Last Name")).toHaveValue("Organa");
	},
};

export const FirstNameOnly: Story = {
	args: { user: { name: { first: "Chewbacca" } } },
	play: async ({ canvas }) => {
		await expect(canvas.getByLabelText("First Name")).toHaveValue("Chewbacca");
		await expect(canvas.getByLabelText("Last Name")).toHaveValue("");
	},
};

export const NoName: Story = {
	args: { user: {} },
	play: async ({ canvas }) => {
		await expect(canvas.getByLabelText("First Name")).toHaveValue("");
		await expect(canvas.getByLabelText("Last Name")).toHaveValue("");
	},
};

export const Clearing: Story = {
	args: { index: 2, user: { name: { first: "Han", last: "Solo" } } },
	play: async ({ args, canvas, userEvent }) => {
		const lastNameInput = canvas.getByLabelText("Last Name");

		await userEvent.clear(lastNameInput);

		await expect(lastNameInput).toHaveValue("");
		await expect(args.onChange).toHaveBeenLastCalledWith("name.last", "", 2);
		await expect(canvas.getByLabelText("First Name")).toHaveValue("Han");
	},
};

export const Keyboard: Story = {
	play: async ({ args, canvas, userEvent }) => {
		await userEvent.tab();
		await expect(canvas.getByLabelText("First Name")).toHaveFocus();
		await userEvent.keyboard("Luke");
		await userEvent.tab();
		await expect(canvas.getByLabelText("Last Name")).toHaveFocus();
		await userEvent.keyboard("Skywalker");

		await expect(args.onChange).toHaveBeenCalledWith("name.first", "Luke", undefined);
		await expect(canvas.getByLabelText("Last Name")).toHaveValue("Skywalker");
	},
};
