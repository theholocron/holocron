import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, waitFor } from "storybook/test";

import { AddButton } from "./index";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const meta = {
	argTypes: {
		onClick: { action: "clicked", description: "The work to do; the button loads until it settles" },
		onError: { action: "error", description: "Called with the error when `onClick` rejects" },
		timeout: { control: { type: "number" }, description: "Milliseconds the success state stays" },
	},
	args: {
		children: "Add a Rando",
		width: "100%",
		onClick: fn(() => wait(100)),
		onError: fn(),
		timeout: 400,
	},
	component: AddButton,
	title: "Interactions/AddButton",
} satisfies Meta<typeof AddButton>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Idle: the label with a plus icon. */
export const Default = {
	play: async ({ canvas }) => {
		const button = canvas.getByRole("button", { name: "Add a Rando" });
		await expect(button).toBeEnabled();
		await expect(button.querySelector("svg.tabler-icon-plus")).toBeInTheDocument();
		await expect(button).not.toHaveAttribute("data-loading");
	},
} satisfies Story;

/** Loading while `onClick` runs, then a check mark for `timeout` milliseconds, then the label again. */
export const OnSuccess = {
	args: {
		onClick: fn(() => wait(300)),
	},
	play: async ({ args, canvas, step, userEvent }) => {
		const button = canvas.getByRole("button", { name: "Add a Rando" });

		await step("shows the loading state while the work runs", async () => {
			await userEvent.click(button);

			await expect(args.onClick).toHaveBeenCalledOnce();
			await expect(button).toBeDisabled();
			await expect(button).toHaveAttribute("data-loading", "true");
			await expect(canvas.getByTestId("add-button-spinner")).toBeInTheDocument();
		});

		await step("shows the success state", async () => {
			await waitFor(() => expect(canvas.getByRole("img", { name: "Added" })).toBeInTheDocument());
			await waitFor(() => expect(button).toBeEnabled());
			await expect(args.onError).not.toHaveBeenCalled();
		});

		await step("returns to the label", async () => {
			await waitFor(() => expect(canvas.getByRole("button", { name: "Add a Rando" })).toBeInTheDocument());
			await expect(button.querySelector("svg.tabler-icon-plus")).toBeInTheDocument();
			await expect(canvas.queryByRole("img", { name: "Added" })).not.toBeInTheDocument();
		});
	},
} satisfies Story;

/** A rejected promise goes to `onError` and the button returns to idle with no success state. */
export const OnError = {
	args: {
		onClick: fn(async () => {
			await wait(100);
			throw new Error("Simulated error!");
		}),
	},
	play: async ({ args, canvas, userEvent }) => {
		const button = canvas.getByRole("button", { name: "Add a Rando" });
		await userEvent.click(button);
		await expect(button).toHaveAttribute("data-loading", "true");

		await waitFor(() => expect(args.onError).toHaveBeenCalledOnce());
		await expect(args.onError).toHaveBeenCalledWith(expect.objectContaining({ message: "Simulated error!" }));

		await waitFor(() => expect(button).toBeEnabled());
		await expect(canvas.queryByRole("img", { name: "Added" })).not.toBeInTheDocument();
		await expect(button).toHaveTextContent("Add a Rando");
	},
} satisfies Story;

/** Something other than an `Error` that is thrown is wrapped in an `Error` before it reaches `onError`. */
export const OnNonErrorRejection = {
	args: {
		onClick: fn(() => Promise.reject(new Error("nope"))),
	},
	play: async ({ args, canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Add a Rando" }));

		await waitFor(() => expect(args.onError).toHaveBeenCalledOnce());
		await expect(args.onError).toHaveBeenCalledWith(expect.objectContaining({ message: "nope" }));
	},
} satisfies Story;

/** `onError` is optional: a rejection without one is swallowed and the button recovers. */
export const WithoutErrorHandler = {
	args: {
		onClick: fn(() => Promise.reject(new Error("unhandled by the parent"))),
		onError: undefined,
	},
	play: async ({ args, canvas, userEvent }) => {
		const button = canvas.getByRole("button", { name: "Add a Rando" });
		await userEvent.click(button);

		await waitFor(() => expect(args.onClick).toHaveBeenCalledOnce());
		await waitFor(() => expect(button).toBeEnabled());
	},
} satisfies Story;

/** `onClick` may be synchronous. */
export const SynchronousAction = {
	args: {
		onClick: fn(),
	},
	play: async ({ args, canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Add a Rando" }));

		await waitFor(() => expect(canvas.getByRole("img", { name: "Added" })).toBeInTheDocument());
		await expect(args.onClick).toHaveBeenCalledOnce();
	},
} satisfies Story;

/** A second click during the loading state does nothing: the button is disabled. */
export const NoDoubleSubmit = {
	args: {
		onClick: fn(() => wait(300)),
		timeout: 100,
	},
	play: async ({ args, canvas, userEvent }) => {
		const button = canvas.getByRole("button", { name: "Add a Rando" });
		await userEvent.click(button);
		// A disabled button has `pointer-events: none`, so a pointer click is refused; the DOM's own click is not.
		button.click();

		await expect(args.onClick).toHaveBeenCalledOnce();
		await waitFor(() => expect(canvas.getByRole("img", { name: "Added" })).toBeInTheDocument());
	},
} satisfies Story;

/** An `icon` replaces the plus icon while idle. */
export const CustomIcon = {
	args: {
		icon: <span data-testid="custom-icon">+</span>,
	},
	play: async ({ canvas }) => {
		await expect(canvas.getByRole("button", { name: /Add a Rando/ })).toBeInTheDocument();
		await expect(canvas.getByTestId("custom-icon")).toBeInTheDocument();
	},
} satisfies Story;

/** The button is reached with `Tab` and activated with `Enter`. */
export const Keyboard = {
	play: async ({ args, canvas, userEvent }) => {
		await userEvent.tab();
		await expect(canvas.getByRole("button", { name: "Add a Rando" })).toHaveFocus();

		await userEvent.keyboard("{Enter}");
		await waitFor(() => expect(args.onClick).toHaveBeenCalledOnce());
		await waitFor(() => expect(canvas.getByRole("img", { name: "Added" })).toBeInTheDocument());
	},
} satisfies Story;
