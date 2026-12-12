import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import * as MockConfiguration from "../configuration/configuration.mock";
import { HookError } from "../hook-error.mock";
import Storage, { useStorage } from "./index";
import * as MockStorage from "./storage.mock";

const meta = {
	argTypes: {
		conf: {
			control: "object",
			description: "The applications configuration object, specifically the application part of it.",
		},
	},
	beforeEach: () => {
		window.sessionStorage.clear();
	},
	component: Storage.Provider,
	title: "Storage",
} satisfies Meta<typeof Storage.Provider>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Writes to and removes from the session store. */
export const Default = {
	args: {
		conf: MockConfiguration.mockConf.application,
	},
	render: (args) => (
		<Storage.Provider {...args}>
			<MockStorage.TestComponent />
		</Storage.Provider>
	),
	play: async ({ canvas, userEvent }) => {
		const initialStorage = await canvas.findByTestId("mock-storage");
		await expect(initialStorage).toBeTruthy();

		await userEvent.click(await canvas.findByRole("button", { name: /send to storage/i }));
		await expect(await canvas.findByText(/"test": "value"/)).toBeInTheDocument();

		await userEvent.click(await canvas.findByRole("button", { name: /remove from storage/i }));
		await expect(canvas.queryByText(/"test": "value"/)).not.toBeInTheDocument();
	},
} satisfies Story;

/** Records the application's name and its version. */
export const WithVersion = {
	args: {
		conf: { ...MockConfiguration.mockConf.application, version: "1.2.3" },
	},
	render: Default.render,
	play: async ({ canvas }) => {
		await expect(await canvas.findByText(/"version": "1.2.3"/)).toBeInTheDocument();
		await expect(await canvas.findByText(/"name": "A Mock Application"/)).toBeInTheDocument();
	},
} satisfies Story;

/** Records the version `0.0.0` when the configuration has none. */
export const WithoutVersion = {
	args: {
		conf: MockConfiguration.mockConf.application,
	},
	render: Default.render,
	play: async ({ canvas }) => {
		await expect(await canvas.findByText(/"version": "0.0.0"/)).toBeInTheDocument();
	},
} satisfies Story;

/** The hook throws when no provider is above it. */
export const WithoutProvider = {
	args: {
		conf: MockConfiguration.mockConf.application,
	},
	render: () => <HookError hook={useStorage} />,
	play: async ({ canvas }) => {
		const errorMessage = await canvas.findByTestId("error-message");
		await expect(errorMessage).toHaveTextContent("useStorage must be used within Storage.Provider!");
	},
} satisfies Story;
