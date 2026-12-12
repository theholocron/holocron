import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { expect } from "storybook/test";

import * as MockConfiguration from "../configuration/configuration.mock";
import ConfigurationStory from "../configuration/configuration.story";
import * as MockLoading from "../loading/loading.mock";
import LoadingStory from "../loading/loading.story";
import * as MockBootstrap from "./bootstrap.mock";
import { Bootstrap } from "./index";

const meta = {
	argTypes: {
		conf: ConfigurationStory.argTypes,
		loader: LoadingStory.argTypes,
	},
	beforeEach: () => {
		window.sessionStorage.clear();
	},
	component: Bootstrap,
	title: "Bootstrap",
} satisfies Meta<typeof Bootstrap>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Renders its children inside every provider. */
export const Default = {
	args: {
		conf: MockConfiguration.mockConf,
		loader: MockLoading.Loader,
	},
	render: (args) => (
		<Bootstrap {...args}>
			<MockConfiguration.TestComponent />
		</Bootstrap>
	),
	play: async ({ canvas }) => {
		const childrenElement = await canvas.findByTestId("mock-configuration");
		await expect(childrenElement).toBeInTheDocument();
	},
} satisfies Story;

/** Shows the loader in place of the children while a child asks for loading. */
export const IsLoading = {
	args: {
		...Default.args,
	},
	render: (args) => (
		<React.StrictMode>
			<Bootstrap {...args}>
				<MockBootstrap.Loading />
			</Bootstrap>
		</React.StrictMode>
	),
	play: async ({ canvas }) => {
		const childrenElement = await canvas.findByTestId("loader");
		await expect(childrenElement).toBeInTheDocument();
	},
} satisfies Story;

/** Takes the loader as an element as well as a component. */
export const LoaderElement = {
	args: {
		...Default.args,
		loader: <MockLoading.Loader />,
	},
	render: IsLoading.render,
	play: IsLoading.play,
} satisfies Story;

/** Records the application and the environment in the session store. */
export const RecordsTheSession = {
	args: {
		...Default.args,
	},
	render: (args) => (
		<Bootstrap {...args}>
			<MockBootstrap.Session />
		</Bootstrap>
	),
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("button", { name: "Read session" }));

		const session = await canvas.findByTestId("session");
		await expect(session).toHaveTextContent('"environment": "development"');
		await expect(session).toHaveTextContent('"id": "mock-app-id"');
	},
} satisfies Story;
