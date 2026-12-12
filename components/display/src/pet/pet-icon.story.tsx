import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { PetIcon } from "./index";

const meta = {
	args: { size: 32 },
	component: PetIcon,
	title: "Display/PetIcon",
} satisfies Meta<typeof PetIcon>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Dog = {
	args: { type: "dog" },
	play: async ({ canvasElement }) => {
		await expect(canvasElement.querySelector("svg.tabler-icon-dog")).toBeInTheDocument();
	},
} satisfies Story;

export const Cat = {
	args: { type: "cat" },
	play: async ({ canvasElement }) => {
		await expect(canvasElement.querySelector("svg.tabler-icon-cat")).toBeInTheDocument();
	},
} satisfies Story;

/** Icon props such as `size` and `color` reach the SVG. */
export const Styled = {
	args: { color: "crimson", size: 64, type: "cat" },
	play: async ({ canvasElement }) => {
		const icon = canvasElement.querySelector("svg.tabler-icon-cat");

		await expect(icon).toHaveAttribute("width", "64");
		await expect(icon).toHaveAttribute("stroke", "crimson");
	},
} satisfies Story;

/** An unknown kind renders nothing. */
export const UnknownKind = {
	args: { type: "fish" as never },
	play: async ({ canvasElement }) => {
		await expect(canvasElement.querySelector("svg")).toBeNull();
	},
} satisfies Story;
