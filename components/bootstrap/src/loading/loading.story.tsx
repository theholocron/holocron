import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { delay, http, HttpResponse } from "msw";
import { expect, waitFor } from "storybook/test";

import { HookError } from "../hook-error.mock";
import Loading, { useLoading } from "./index";
import * as MockLoading from "./loading.mock";

const meta = {
	argTypes: {
		loader: {
			description: "Loader component",
		},
	},
	component: Loading.Provider,
	parameters: {
		msw: {
			handlers: [
				http.get("/api/data", async () => {
					await delay(300);
					return HttpResponse.json({ message: "Success" });
				}),
			],
		},
	},
	title: "Loading",
} satisfies Meta<typeof Loading.Provider>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Shows the loader, a component, while a request is in flight, then the children again. */
export const Default = {
	args: {
		loader: MockLoading.Loader,
	},
	render: (args) => (
		<Loading.Provider {...args}>
			<MockLoading.TestComponent />
		</Loading.Provider>
	),
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("button", { name: "Fetch Data" }));

		const loader = await canvas.findByTestId("loader");
		await expect(loader).toBeInTheDocument();
		await expect(canvas.queryByRole("button", { name: "Fetch Data" })).not.toBeInTheDocument();

		await waitFor(() => expect(canvas.queryByTestId("loader")).not.toBeInTheDocument(), { timeout: 3000 });
		await expect(canvas.getByRole("button", { name: "Fetch Data" })).toBeInTheDocument();
	},
} satisfies Story;

/** Takes the loader as an element as well as a component. */
export const LoaderElement = {
	args: {
		loader: <MockLoading.Loader />,
	},
	render: Default.render,
	play: Default.play,
} satisfies Story;

/** Shows the children until loading starts. */
export const NotLoading = {
	args: {
		loader: MockLoading.Loader,
	},
	render: Default.render,
	play: async ({ canvas }) => {
		await expect(await canvas.findByRole("button", { name: "Fetch Data" })).toBeInTheDocument();
		await expect(canvas.queryByTestId("loader")).not.toBeInTheDocument();
	},
} satisfies Story;

/** The hook throws when no provider is above it. */
export const WithoutProvider = {
	args: {
		loader: MockLoading.Loader,
	},
	render: () => <HookError hook={useLoading} />,
	play: async ({ canvas }) => {
		const errorMessage = await canvas.findByTestId("error-message");
		await expect(errorMessage).toHaveTextContent("useLoading must be used within Loading.Provider!");
	},
} satisfies Story;
