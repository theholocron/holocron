import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { konami } from "@theholocron/misc-utils";
import { expect } from "storybook/test";

import { HookError } from "../hook-error.mock";
import Konami, { useKonami } from "./index";
import * as MockKonami from "./konami.mock";

const meta = {
	component: Konami.Provider,
	title: "Konami",
} satisfies Meta<typeof Konami.Provider>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Turns on once the Konami code is typed. */
export const Default = {
	render: () => (
		<Konami.Provider>
			<MockKonami.TestComponent />
		</Konami.Provider>
	),
	play: async ({ canvas, userEvent }) => {
		const component = await canvas.findByTestId("has-entered");
		await expect(component).toHaveTextContent(/^Not Entered$/);

		for (const key of konami.CODE) {
			await userEvent.keyboard(`[${key}]`);
		}

		await expect(component).toHaveTextContent(/^Entered$/);
	},
} satisfies Story;

/** Stays off when the keys are not the code. */
export const WrongKeys = {
	render: Default.render,
	play: async ({ canvas, userEvent }) => {
		const component = await canvas.findByTestId("has-entered");

		await userEvent.keyboard("hello");

		await expect(component).toHaveTextContent(/^Not Entered$/);
	},
} satisfies Story;

/** The hook throws when no provider is above it. */
export const WithoutProvider = {
	render: () => <HookError hook={useKonami} />,
	play: async ({ canvas }) => {
		const errorMessage = await canvas.findByTestId("error-message");
		await expect(errorMessage).toHaveTextContent("useKonami must be used within Konami.Provider!");
	},
} satisfies Story;
