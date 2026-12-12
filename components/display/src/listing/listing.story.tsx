import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { Rando, type RandoProps } from "../rando";
import { Listing } from "./index";

const meta = {
	args: {
		component: Rando,
		data: [
			{
				location: "1111 Sunset Blvd.",
				name: "Eleanor Sanchez",
				relatedNames: [
					{ name: { first: "Alice", last: "Smith" } },
					{ name: { first: "Bob", last: "Smith" } },
					{ name: { first: "Charlie", last: "Smith" } },
					{ name: { first: "Diana", last: "Smith" } },
				],
			},
			{
				location: "2222 Sunrise Ave.",
				name: "Baz Quux",
			},
		],
		noun: "rando",
	},
	component: Listing<RandoProps>,
	title: "Display/Listing",
} satisfies Meta<typeof Listing<RandoProps>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Simple = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(await canvas.findByText("2")).toBeInTheDocument();
		await expect(await canvas.findByText("randos")).toBeInTheDocument();
		await expect(await canvas.findByText("Eleanor Sanchez")).toBeInTheDocument();
		await expect(await canvas.findByText("Baz Quux")).toBeInTheDocument();
	},
} satisfies Story;

/** One item uses the singular noun. */
export const Single = {
	args: { data: [{ name: "Baz Quux" }] },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(await canvas.findByText("1")).toBeInTheDocument();
		await expect(await canvas.findByText("rando")).toBeInTheDocument();
	},
} satisfies Story;

/** No items: a count of zero and no rows. */
export const Empty = {
	args: { data: [] },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(await canvas.findByText("0")).toBeInTheDocument();
		await expect(await canvas.findByText("randos")).toBeInTheDocument();
		await expect(canvas.queryByText("Baz Quux")).toBeNull();
	},
} satisfies Story;
