import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { HookError } from "../hook-error.mock";
import * as MockEnvironment from "./environment.mock";
import Environment, { useEnvironment } from "./index";

const meta = {
	component: Environment.Provider,
	title: "Environment",
} satisfies Meta<typeof Environment.Provider>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Shares the environment; the tests run with `NEXT_PUBLIC_ENVIRONMENT=development`. */
export const Default = {
	render: () => (
		<Environment.Provider>
			<MockEnvironment.TestComponent />
		</Environment.Provider>
	),
	play: async ({ canvas }) => {
		const environmentDisplay = await canvas.findByTestId("environment-display");
		await expect(environmentDisplay).toHaveTextContent("Current Environment: development");
	},
} satisfies Story;

/** The hook throws when no provider is above it. */
export const WithoutProvider = {
	render: () => <HookError hook={useEnvironment} />,
	play: async ({ canvas }) => {
		const errorMessage = await canvas.findByTestId("error-message");
		await expect(errorMessage).toHaveTextContent("useEnvironment must be used within Environment.Provider!");
	},
} satisfies Story;
