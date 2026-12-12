import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { Pet } from "./index";

const meta = {
	component: Pet,
	title: "Display/Pet",
} satisfies Meta<typeof Pet>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Dog = {
	args: { name: "Max", type: "dog" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText("Max")).toBeInTheDocument();
		await expect(canvasElement.querySelector("svg.tabler-icon-dog")).toBeInTheDocument();
	},
} satisfies Story;

export const Cat = {
	args: { name: "Luna", type: "cat" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText("Luna")).toBeInTheDocument();
		await expect(canvasElement.querySelector("svg.tabler-icon-cat")).toBeInTheDocument();
	},
} satisfies Story;

/** A kind that is not a cat or a dog (a caller that skips type checking) shows the name and no icon. */
export const UnknownKind = {
	args: { name: "Goldie", type: "fish" as never },
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("Goldie")).toBeInTheDocument();
		await expect(canvasElement.querySelector("svg")).toBeNull();
	},
} satisfies Story;
