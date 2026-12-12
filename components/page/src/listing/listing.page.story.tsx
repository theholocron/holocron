import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, waitFor } from "storybook/test";

import { ListingPage } from "./listing.page.tsx";

// Fixed moments so the greeting and its icon do not depend on when the test runs.
const MORNING = new Date("2024-01-01T08:00:00");
const AFTERNOON = new Date("2024-01-01T14:00:00");
const EVENING = new Date("2024-01-01T20:00:00");

const meta = {
	args: {
		date: MORNING,
		onAdd: fn(() => Promise.resolve()),
		onAddError: fn(),
	},
	component: ListingPage,
	parameters: { layout: "padded" },
	title: "Pages/Listing",
} satisfies Meta<typeof ListingPage>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The default page: a morning greeting and the two sample users. */
export const Simple = {
	args: {},
	play: async ({ canvas }) => {
		await expect(await canvas.findByText("Good Morning")).toBeInTheDocument();
		await expect(await canvas.findByText("Newton")).toBeInTheDocument();

		// The total count and the pluralised noun
		await expect(await canvas.findByText("2")).toBeInTheDocument();
		await expect(await canvas.findByText("randos")).toBeInTheDocument();

		await expect(await canvas.findByText("Eleanor Sanchez")).toBeInTheDocument();
		await expect(await canvas.findByText("Baz Quux")).toBeInTheDocument();
	},
} satisfies Story;

export const Afternoon = {
	args: { date: AFTERNOON, who: "Ada" },
	play: async ({ canvas, canvasElement }) => {
		await expect(await canvas.findByText("Good Afternoon")).toBeInTheDocument();
		await expect(await canvas.findByText("Ada")).toBeInTheDocument();
		await expect(canvasElement.querySelector("svg.tabler-icon-sun")).toBeInTheDocument();
	},
} satisfies Story;

export const Evening = {
	args: { date: EVENING },
	play: async ({ canvas, canvasElement }) => {
		await expect(await canvas.findByText("Good Evening")).toBeInTheDocument();
		await expect(canvasElement.querySelector("svg.tabler-icon-moon")).toBeInTheDocument();
	},
} satisfies Story;

export const SingleUser = {
	args: { users: [{ location: "3333 Moonrise Rd.", name: "Solo Person" }] },
	play: async ({ canvas }) => {
		await expect(await canvas.findByText("1")).toBeInTheDocument();
		await expect(await canvas.findByText("rando")).toBeInTheDocument();
		await expect(await canvas.findByText("Solo Person")).toBeInTheDocument();
	},
} satisfies Story;

export const CustomNoun = {
	args: { noun: "member" },
	play: async ({ canvas }) => {
		await expect(await canvas.findByRole("button", { name: /Add a member/i })).toBeInTheDocument();
		await expect(await canvas.findByText("members")).toBeInTheDocument();
	},
} satisfies Story;

export const Loading = {
	args: { isLoading: true },
	play: async ({ canvas }) => {
		await expect(await canvas.findByTestId("listing-page-loading")).toHaveAttribute("aria-busy", "true");
		await expect(canvas.queryByText("Eleanor Sanchez")).not.toBeInTheDocument();
	},
} satisfies Story;

export const Empty = {
	args: { users: [] },
	play: async ({ canvas }) => {
		await expect(await canvas.findByText("No randos yet.")).toBeInTheDocument();
		await expect(canvas.queryByText("Eleanor Sanchez")).not.toBeInTheDocument();
	},
} satisfies Story;

export const ErrorState = {
	args: { error: new Error("The server did not answer.") },
	play: async ({ canvas }) => {
		const alert = await canvas.findByRole("alert");
		await expect(alert).toHaveTextContent("Unable to load");
		await expect(alert).toHaveTextContent("The server did not answer.");
		await expect(canvas.queryByText("Eleanor Sanchez")).not.toBeInTheDocument();
	},
} satisfies Story;

export const ErrorMessage = {
	args: { error: "Offline." },
	play: async ({ canvas }) => {
		await expect(await canvas.findByRole("alert")).toHaveTextContent("Offline.");
	},
} satisfies Story;

/** Pressing the button runs `onAdd` and the button shows its busy then success states. */
export const AddSucceeds = {
	play: async ({ args, canvas, canvasElement, userEvent }) => {
		const button = await canvas.findByRole("button", { name: /Add a rando/i });
		await userEvent.click(button);

		await expect(args.onAdd).toHaveBeenCalledTimes(1);
		await expect(args.onAddError).not.toHaveBeenCalled();

		await waitFor(() => expect(canvasElement.querySelector("svg.tabler-icon-check")).toBeInTheDocument());
	},
} satisfies Story;

/** When `onAdd` rejects, the error reaches `onAddError` and the button recovers. */
export const AddFails = {
	args: { onAdd: fn(() => Promise.reject(new Error("Could not add."))) },
	play: async ({ args, canvas, userEvent }) => {
		const button = await canvas.findByRole("button", { name: /Add a rando/i });
		await userEvent.click(button);

		await expect(args.onAdd).toHaveBeenCalledTimes(1);
		await expect(args.onAddError).toHaveBeenCalledWith(expect.objectContaining({ message: "Could not add." }));
		await expect(await canvas.findByRole("button", { name: /Add a rando/i })).toBeEnabled();
	},
} satisfies Story;
