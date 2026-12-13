import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { HookError } from "../hook-error.mock";
import * as MockFullStory from "./fullstory.mock";
import FullStory, { useFullStory } from "./index";

const meta = {
	component: FullStory.Provider,
	title: "FullStory",
} satisfies Meta<typeof FullStory.Provider>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Records nothing: there is no org id, and `enabled` and `consent` are `false`. */
export const Default = {
	render: () => (
		<FullStory.Provider>
			<MockFullStory.TestComponent />
		</FullStory.Provider>
	),
	play: async ({ canvas }) => {
		const state = await canvas.findByTestId("fullstory-state");
		await expect(state).toHaveTextContent("Not consented, not ready");
	},
} satisfies Story;

/** Still records nothing: an org id and `enabled`, but the person has not consented. */
export const WithoutConsent = {
	render: () => (
		<FullStory.Provider enabled orgId="o-EXAMPLE-na1">
			<MockFullStory.TestComponent />
		</FullStory.Provider>
	),
	play: async ({ canvas }) => {
		const state = await canvas.findByTestId("fullstory-state");
		await expect(state).toHaveTextContent("Not consented, not ready");
	},
} satisfies Story;

/** The hook throws when no provider is above it. */
export const WithoutProvider = {
	render: () => <HookError hook={useFullStory} />,
	play: async ({ canvas }) => {
		const errorMessage = await canvas.findByTestId("error-message");
		await expect(errorMessage).toHaveTextContent("useFullStory must be used within FullStory.Provider!");
	},
} satisfies Story;

/** Recording starts, in `devMode` so nothing is sent, and the controls can be used before and after it. */
export const Recording = {
	render: () => (
		<FullStory.Provider consent devMode enabled orgId="o-EXAMPLE-na1">
			<MockFullStory.ControlsComponent />
		</FullStory.Provider>
	),
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Identify" }));
		await expect(await canvas.findByText("Consented, ready")).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "Identify" }));
		await userEvent.click(canvas.getByRole("button", { name: "Track" }));
		await userEvent.click(canvas.getByRole("button", { name: "Anonymize" }));
	},
} satisfies Story;

/** The controls do nothing, and do not fail, while nothing is recording. */
export const ControlsWithoutRecording = {
	render: () => (
		<FullStory.Provider enabled orgId="o-EXAMPLE-na1">
			<MockFullStory.ControlsComponent />
		</FullStory.Provider>
	),
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Identify" }));
		await userEvent.click(canvas.getByRole("button", { name: "Track" }));
		await userEvent.click(canvas.getByRole("button", { name: "Anonymize" }));
		await expect(canvas.getByText("Not consented, not ready")).toBeVisible();
	},
} satisfies Story;
