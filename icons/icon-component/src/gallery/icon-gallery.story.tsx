import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import * as demo from "../fixtures/demo";
import { IconGallery } from "./icon-gallery";
import type { GallerySet } from "./use-icon-gallery";

// Every set committed under `src/generated/`, found when Storybook starts, whichever of them are present, then the
// synthetic `demo` set.
const generated = import.meta.glob<GallerySet>("../generated/*/index.ts", { eager: true });
const sets: Record<string, GallerySet> = { demo };

for (const [file, set] of Object.entries(generated)) {
	const id = /generated\/([^/]+)\//.exec(file)?.[1];

	if (id) {
		sets[id] = set;
	}
}

const meta = {
	args: { sets },
	component: IconGallery,
	parameters: { layout: "padded" },
	title: "Icons/Gallery",
} satisfies Meta<typeof IconGallery>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Every icon of every generated set, then the demo set. Type in the box to filter by name. */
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

		await userEvent.type(canvas.getByRole("searchbox", { name: /search icons/i }), "arro");

		await expect(canvas.getAllByText("arrow").length).toBeGreaterThan(0);
		await expect(canvas.queryByText("box")).not.toBeInTheDocument();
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
