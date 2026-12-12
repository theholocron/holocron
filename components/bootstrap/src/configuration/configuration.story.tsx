import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { HookError } from "../hook-error.mock";
import * as MockConfiguration from "./configuration.mock";
import Configuration, { useConfiguration } from "./index";

const meta = {
	argTypes: {
		conf: {
			control: "object",
			defaultValue: MockConfiguration.mockConf,
			description: "The applications configuration.",
		},
	},
	component: Configuration.Provider,
	title: "Configuration",
} satisfies Meta<typeof Configuration.Provider>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Shares the configuration with its children. */
export const Default = {
	render: (args) => (
		<Configuration.Provider {...args}>
			<MockConfiguration.TestComponent />
		</Configuration.Provider>
	),
	args: {
		conf: MockConfiguration.mockConf,
	},
	play: async ({ canvas }) => {
		const initialStorage = await canvas.findByTestId("mock-configuration");
		await expect(initialStorage).toBeTruthy();

		const appId = await canvas.findByText(/"id": "mock-app-id"/);
		await expect(appId).toBeInTheDocument();

		const appName = await canvas.findByText(/"name": "A Mock Application"/);
		await expect(appName).toBeInTheDocument();
	},
} satisfies Story;

/** The hook throws when no provider is above it. */
export const WithoutProvider = {
	args: {
		conf: MockConfiguration.mockConf,
	},
	render: () => <HookError hook={useConfiguration} />,
	play: async ({ canvas }) => {
		const errorMessage = await canvas.findByTestId("error-message");
		await expect(errorMessage).toHaveTextContent("useConfiguration must be used within Configuration.Provider!");
	},
} satisfies Story;

/** Falls back to the id when the slug is empty. */
export const FallbackSlug = {
	args: {
		conf: {
			...MockConfiguration.mockConf,
			application: {
				...MockConfiguration.mockConf.application,
				name: "",
				id: "fallback-slug",
				slug: "",
			},
		},
	},
	render: Default.render.bind({}),
	play: async ({ canvas }) => {
		const appName = await canvas.findByText(/"slug": "fallback-slug"/);
		await expect(appName).toBeInTheDocument();
	},
} satisfies Story;

/** Falls back to the name, in title case, when there is no title. */
export const FallbackTitle = {
	args: {
		conf: MockConfiguration.mockConf,
	},
	render: Default.render.bind({}),
	play: async ({ canvas }) => {
		const appName = await canvas.findByText(/"title": "A Mock Application"/);
		await expect(appName).toBeInTheDocument();
	},
} satisfies Story;

/** Keeps a title it is given and kebab-cases a slug it is given. */
export const ExplicitSlugAndTitle = {
	args: {
		conf: {
			application: {
				id: "mock-app-id",
				name: "A Mock Application",
				slug: "My Custom Slug",
				title: "My Custom Title",
			},
		},
	},
	render: Default.render.bind({}),
	play: async ({ canvas }) => {
		await expect(await canvas.findByText(/"slug": "my-custom-slug"/)).toBeInTheDocument();
		await expect(await canvas.findByText(/"title": "My Custom Title"/)).toBeInTheDocument();
	},
} satisfies Story;
