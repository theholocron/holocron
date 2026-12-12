import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";

import { Relationship } from "./index";

const meta = {
	argTypes: {
		fields: { description: "The starting values of the person" },
		index: { description: "The position of this person in the form" },
		label: { description: "The label above the relationship select" },
		onChange: { description: "Called with the field name, the new value and the index" },
		options: { description: "The relationships to choose from" },
		placeholder: { description: "The hint in the empty relationship select" },
	},
	args: {
		fields: { firstName: "", lastName: "", relationship: "" },
		index: 0,
		onChange: fn(),
	},
	component: Relationship,
	title: "Forms/Relationship",
} satisfies Meta<typeof Relationship>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
	play: async ({ args, canvas, userEvent }) => {
		await userEvent.type(await canvas.findByPlaceholderText("e.g. father, mother, spouse"), "Sibling");
		await userEvent.click(await canvas.findByRole("option", { name: "Sibling" }));
		await userEvent.type(canvas.getByLabelText("First Name"), "Luke");
		await userEvent.type(canvas.getByLabelText("Last Name"), "Skywalker");

		await expect(args.onChange).toHaveBeenCalledWith("relationship", "Sibling", 0);
		await expect(args.onChange).toHaveBeenCalledWith("firstName", "Luke", 0);
		await expect(args.onChange).toHaveBeenLastCalledWith("lastName", "Skywalker", 0);
	},
};

export const Prefilled: Story = {
	args: { fields: { firstName: "Leia", lastName: "Organa", relationship: "Sibling" } },
	play: async ({ canvas }) => {
		await expect(await canvas.findByLabelText("Relationship")).toHaveValue("Sibling");
		await expect(canvas.getByLabelText("First Name")).toHaveValue("Leia");
		await expect(canvas.getByLabelText("Last Name")).toHaveValue("Organa");
	},
};

export const CustomLabelAndOptions: Story = {
	args: { index: 3, label: "Pets", options: ["Dog", "Cat"], placeholder: "Select a pet" },
	play: async ({ args, canvas, userEvent }) => {
		await userEvent.click(await canvas.findByLabelText("Pets"));
		await userEvent.click(await canvas.findByRole("option", { name: "Cat" }));

		await expect(args.onChange).toHaveBeenCalledWith("relationship", "Cat", 3);
		await expect(canvas.queryByRole("option", { name: "Sibling" })).not.toBeInTheDocument();
	},
};

export const NewRelationship: Story = {
	play: async ({ args, canvas, userEvent }) => {
		await userEvent.type(await canvas.findByLabelText("Relationship"), "Padawan");
		await userEvent.click(await canvas.findByText("+ Create Padawan"));

		await expect(args.onChange).toHaveBeenCalledWith("relationship", "Padawan", 0);
	},
};
