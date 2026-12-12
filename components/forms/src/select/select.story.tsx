import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";

import { Select } from "./index";
import { pets } from "./select.mock";

const meta = {
	argTypes: {
		canCreate: {
			description: "Whether or not to create the option, if not found",
		},
		defaultValue: {
			description: "The option that is selected at first",
		},
		description: {
			description: "Text under the label that explains the field",
		},
		disabled: {
			description: "Disables the input",
		},
		error: {
			description: "An error message shown under the input",
		},
		label: {
			description: "The label above the select box",
		},
		onChange: {
			description: "Called with the chosen or created option",
		},
		options: {
			description: "The options to pick from",
		},
		placeholder: {
			description: "A hint provided to the user",
		},
		required: {
			description: "Marks the field as required",
		},
	},
	args: {
		label: "Pets",
		onChange: fn(),
		options: pets,
		placeholder: "Select a pet",
	},
	component: Select,
	title: "Forms/Select",
} satisfies Meta<typeof Select>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
	play: async ({ args, canvas, userEvent }) => {
		const userInput = "🐠 Fish";
		const input = await canvas.findByPlaceholderText("Select a pet");

		await userEvent.type(input, "Fish");
		await userEvent.click(await canvas.findByText(userInput));

		await expect(input).toHaveValue(userInput);
		await expect(args.onChange).toHaveBeenCalledWith(userInput);
	},
};

export const WithCreation: Story = {
	args: { canCreate: true },
	play: async ({ args, canvas, userEvent }) => {
		const missing = "Panda";
		const input = await canvas.findByPlaceholderText("Select a pet");

		await userEvent.type(input, missing);
		await userEvent.click(await canvas.findByText(`+ Create ${missing}`));

		await expect(input).toHaveValue(missing);
		await expect(args.onChange).toHaveBeenCalledWith(missing);

		// The new option joins the list
		await userEvent.click(input);
		await expect(await canvas.findByRole("option", { name: missing })).toBeInTheDocument();
	},
};

export const NoCreationWithoutPermission: Story = {
	play: async ({ canvas, userEvent }) => {
		const input = await canvas.findByPlaceholderText("Select a pet");

		await userEvent.type(input, "Panda");

		await expect(canvas.queryByText("+ Create Panda")).not.toBeInTheDocument();
		await expect(canvas.queryAllByRole("option")).toHaveLength(0);
	},
};

export const Filtering: Story = {
	play: async ({ canvas, userEvent }) => {
		const input = await canvas.findByPlaceholderText("Select a pet");

		await userEvent.type(input, "bi");

		await expect(await canvas.findByRole("option", { name: "🐦 Bird" })).toBeInTheDocument();
		await expect(await canvas.findByRole("option", { name: "🐰 Rabbit" })).toBeInTheDocument();
		await expect(canvas.queryByRole("option", { name: "🐶 Dog" })).not.toBeInTheDocument();
	},
};

export const Keyboard: Story = {
	play: async ({ args, canvas, userEvent }) => {
		const input = await canvas.findByPlaceholderText("Select a pet");

		await userEvent.click(input);
		await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");

		await expect(input).toHaveValue("🐱 Cat");
		await expect(args.onChange).toHaveBeenCalledWith("🐱 Cat");
	},
};

export const EscapeCloses: Story = {
	play: async ({ canvas, userEvent }) => {
		const input = await canvas.findByPlaceholderText("Select a pet");

		await userEvent.click(input);
		await expect(await canvas.findByRole("option", { name: "🐶 Dog" })).toBeVisible();

		await userEvent.keyboard("{Escape}");
		await expect(canvas.queryByRole("option", { name: "🐶 Dog" })).not.toBeInTheDocument();
	},
};

export const ResetsOnBlur: Story = {
	play: async ({ args, canvas, userEvent }) => {
		const input = await canvas.findByPlaceholderText("Select a pet");

		await userEvent.type(input, "Fish");
		await userEvent.tab();

		await expect(input).toHaveValue("");
		await expect(args.onChange).not.toHaveBeenCalled();
	},
};

export const WithDefaultValue: Story = {
	args: { defaultValue: "🐢 Turtle" },
	play: async ({ canvas }) => {
		await expect(await canvas.findByPlaceholderText("Select a pet")).toHaveValue("🐢 Turtle");
	},
};

export const WithDescription: Story = {
	args: { description: "The animal that lives with you" },
	play: async ({ canvas }) => {
		await expect(canvas.getByText("The animal that lives with you")).toBeVisible();
	},
};

export const Required: Story = {
	args: { required: true },
	play: async ({ canvas }) => {
		await expect(await canvas.findByPlaceholderText("Select a pet")).toBeRequired();
	},
};

export const WithError: Story = {
	args: { error: "Pick a pet" },
	play: async ({ canvas }) => {
		const input = await canvas.findByPlaceholderText("Select a pet");

		await expect(canvas.getByText("Pick a pet")).toBeVisible();
		await expect(input).toBeInvalid();
	},
};

export const Disabled: Story = {
	args: { disabled: true },
	play: async ({ args, canvas, userEvent }) => {
		const input = await canvas.findByPlaceholderText("Select a pet");

		await expect(input).toBeDisabled();
		await userEvent.click(input);

		await expect(canvas.queryByRole("option", { name: "🐶 Dog" })).not.toBeInTheDocument();
		await expect(args.onChange).not.toHaveBeenCalled();
	},
};
