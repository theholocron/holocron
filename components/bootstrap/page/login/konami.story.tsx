import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { AnimatedImage } from "./konami";

const meta = {
	component: AnimatedImage,
	title: "AnimatedImage",
} satisfies Meta<typeof AnimatedImage>;
export default meta;

type Story = StoryObj<typeof meta>;

/** The picture that slides across the page once the Konami code is entered. */
export const Default = {
	play: async ({ canvas }) => {
		await expect(await canvas.findByAltText("the konami code")).toBeInTheDocument();
	},
} satisfies Story;
