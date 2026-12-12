import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { Rando } from "./index";

const meta = {
	args: {
		location: "1111 Sunset Blvd.",
		name: "Eleanor Sanchez",
	},
	component: Rando,
	title: "Display/Rando",
} satisfies Meta<typeof Rando>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText("Eleanor Sanchez")).toBeInTheDocument();
		await expect(canvas.getByText("1111 Sunset Blvd.")).toBeInTheDocument();
		await expect(canvas.queryByText("Max")).toBeNull();
		// The avatar shows the initials of the name.
		await expect(canvas.getByText("ES")).toBeInTheDocument();
	},
} satisfies Story;

export const WithPet = {
	args: { pet: { name: "Max", type: "dog" } },
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("Max")).toBeInTheDocument();
	},
} satisfies Story;

export const WithRelatedNames = {
	args: {
		relatedNames: [
			{ name: { first: "Alice", last: "Smith" } },
			{ name: { first: "Bob", last: "Smith" } },
			{ name: { first: "Charlie", last: "Smith" } },
		],
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText("Alice, Bob")).toBeInTheDocument();
		await expect(canvas.getByRole("button", { name: "and 1 more" })).toBeInTheDocument();
	},
} satisfies Story;

export const WithoutLocation = {
	args: { location: undefined },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText("Eleanor Sanchez")).toBeInTheDocument();
		await expect(canvas.queryByText("1111 Sunset Blvd.")).toBeNull();
	},
} satisfies Story;

/** `component` sets what the row is, here a link with a destination. */
export const AsLink = {
	args: { component: "a" },
	render: (args) => <Rando {...args} component="a" />,
	play: async ({ canvasElement }) => {
		await expect(canvasElement.querySelector("a")).toBeInTheDocument();
	},
} satisfies Story;

/** A component, such as a router's `Link`, is given the row's props and renders the row itself. */
export const AsComponent = {
	args: {
		component: (props: React.ComponentProps<"a">) => <a {...props} data-testid="custom-link" href="/people/1" />,
	},
	play: async ({ canvas }) => {
		const link = canvas.getByTestId("custom-link");

		await expect(link).toHaveAttribute("href", "/people/1");
		await expect(link).toHaveTextContent("Eleanor Sanchez");
	},
} satisfies Story;
