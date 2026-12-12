import type { Meta, StoryObj } from "@storybook/react-vite";
import MockDate from "mockdate";
import { expect } from "storybook/test";

import { TimeOfDayIcon } from "./index";

const at = (hour: number) => new Date(2024, 0, 1, hour, 0, 0, 0);

const meta = {
	args: { size: 48, stroke: 1 },
	argTypes: {
		date: {
			control: { type: "select" },
			mapping: { Morning: at(5), Afternoon: at(12), Evening: at(19) },
			options: ["Morning", "Afternoon", "Evening"],
		},
	},
	component: TimeOfDayIcon,
	title: "Display/TimeOfDayIcon",
} satisfies Meta<typeof TimeOfDayIcon>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Morning = {
	args: { date: at(5) },
	play: async ({ canvasElement }) => {
		await expect(canvasElement.querySelector("svg.tabler-icon-sunrise")).toBeInTheDocument();
	},
} satisfies Story;

export const Afternoon = {
	args: { date: at(12) },
	play: async ({ canvasElement }) => {
		await expect(canvasElement.querySelector("svg.tabler-icon-sun")).toBeInTheDocument();
	},
} satisfies Story;

export const Evening = {
	args: { date: at(19) },
	play: async ({ canvasElement }) => {
		await expect(canvasElement.querySelector("svg.tabler-icon-moon")).toBeInTheDocument();
	},
} satisfies Story;

/** With no date the icon follows the current time. The clock is held at noon, so the snapshot does not change by the hour. */
export const Now = {
	beforeEach: () => {
		MockDate.set(at(12));

		return () => MockDate.reset();
	},
	play: async ({ canvasElement }) => {
		await expect(canvasElement.querySelector("svg.tabler-icon-sun")).toBeInTheDocument();
	},
} satisfies Story;
