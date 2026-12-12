import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import { RelatedNames } from "./index";

const meta = {
	component: RelatedNames,
	title: "Display/RelatedNames",
} satisfies Meta<typeof RelatedNames>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Two people who share a last name show their first names, with no toggle. */
export const SharedLastName = {
	args: {
		users: [{ name: { first: "Alice", last: "Smith" } }, { name: { first: "Bob", last: "Smith" } }],
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText("Alice, Bob")).toBeInTheDocument();
		await expect(canvas.queryByRole("button")).toBeNull();
	},
} satisfies Story;

/** Different last names show the full names. */
export const DifferentLastNames = {
	args: {
		users: [{ name: { first: "Alice", last: "Smith" } }, { name: { first: "Bob", last: "Jones" } }],
	},
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("Alice Smith, Bob Jones")).toBeInTheDocument();
	},
} satisfies Story;

/** A person with no last name does not make the others' last names count as different. */
export const MissingLastName = {
	args: {
		users: [{ name: { first: "Alice", last: "Smith" } }, { name: { first: "Bob", last: "" } }],
	},
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).getByText("Alice, Bob")).toBeInTheDocument();
	},
} satisfies Story;

/** More than two people: the button shows everyone, then folds them away again. */
export const ShowAll = {
	args: {
		users: [
			{ name: { first: "Alice", last: "Smith" } },
			{ name: { first: "Bob", last: "Smith" } },
			{ name: { first: "Charlie", last: "Smith" } },
			{ name: { first: "Diana", last: "Smith" } },
		],
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByText("Alice, Bob")).toBeInTheDocument();
		await userEvent.click(canvas.getByRole("button", { name: "and 2 more" }));
		await expect(canvas.getByText("Alice, Bob, Charlie, Diana")).toBeInTheDocument();
		await userEvent.click(canvas.getByRole("button", { name: "Show less" }));
		await expect(canvas.getByText("Alice, Bob")).toBeInTheDocument();
	},
} satisfies Story;

/** Nobody to show: an empty line and no button. */
export const Empty = {
	args: { users: [] },
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).queryByRole("button")).toBeNull();
	},
} satisfies Story;

/** Icon props reach the leading icon. */
export const CustomIcon = {
	args: {
		icon: { color: "crimson", size: 32 },
		users: [{ name: { first: "Alice", last: "Smith" } }],
	},
	play: async ({ canvasElement }) => {
		await expect(canvasElement.querySelector("svg.tabler-icon-users")).toHaveAttribute("width", "32");
	},
} satisfies Story;
