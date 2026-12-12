import type { Meta, StoryObj } from "@storybook/react-vite";
import * as pika from "@theholocron/symbolset-icons/pika";
import * as standard from "@theholocron/symbolset-icons/standard";
import { expect, userEvent, within } from "storybook/test";

import { IconGallery } from "./icon-gallery";

// Two of the sets, enough to show the gallery's search across sets.
const sets = { pika, standard };

const meta = {
	args: { sets },
	component: IconGallery,
	parameters: { layout: "padded" },
	title: "Icons/Gallery",
} satisfies Meta<typeof IconGallery>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Every icon of the two sets. Type in the box to filter by name. */
export const Gallery = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByRole("status")).toHaveTextContent(/\d+ icons/);
		// One query on the document, not a text search over every icon: with all the sets committed, that search walks
		// thousands of nodes and ran past the 15 second test timeout on a CI runner.
		await expect(canvasElement.querySelector("svg use")).not.toBeNull();
	},
} satisfies Story;

/** The search keeps the icons whose name contains what is typed, in every set. */
export const Search = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await userEvent.type(canvas.getByRole("searchbox", { name: /search icons/i }), "cross");

		await expect(canvas.getAllByText("crosshair").length).toBeGreaterThan(0);
		await expect(canvas.queryByText("cursor")).not.toBeInTheDocument();
	},
} satisfies Story;

/** A search nothing answers to leaves no icon and says so. */
export const NoMatch = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await userEvent.type(canvas.getByRole("searchbox"), "no-such-icon");

		await expect(canvas.getByRole("status")).toHaveTextContent("0 icons");
		await expect(canvasElement.querySelector("svg use")).toBeNull();
	},
} satisfies Story;
