import type { Meta, StoryObj } from "@storybook/react-vite";
import { IconMoon, IconSun, IconSunrise } from "@tabler/icons-react";
import { expect, within } from "storybook/test";

import { Greeting } from "./index";

const meta = {
	component: Greeting,
	title: "Display/Greeting",
} satisfies Meta<typeof Greeting>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default = {
	args: {
		icon: IconMoon,
		when: "Evening",
		who: "John Doe",
	},
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		const greeting = canvas.getByTestId("greeting");

		await expect(greeting).toHaveTextContent("Good Evening");
		await expect(canvas.getByRole("heading")).toHaveTextContent(args.who);
		await expect(greeting.querySelector("svg.tabler-icon")).toBeInTheDocument();
	},
} satisfies Story;

export const Morning = {
	args: { icon: IconSunrise, when: "Morning", who: "Jane Doe" },
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).getByTestId("greeting")).toHaveTextContent("Good Morning");
	},
} satisfies Story;

export const Afternoon = {
	args: { icon: IconSun, when: "Afternoon", who: "Jane Doe" },
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).getByTestId("greeting")).toHaveTextContent("Good Afternoon");
	},
} satisfies Story;

/** With no `when`, the greeting falls back to "Good Day". */
export const DefaultWhen = {
	args: { who: "Jane Doe" },
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).getByTestId("greeting")).toHaveTextContent("Good Day");
	},
} satisfies Story;

/** Without an icon, only the text shows. */
export const WithoutIcon = {
	args: { when: "Evening", who: "Jane Doe" },
	play: async ({ canvasElement }) => {
		await expect(canvasElement.querySelector("svg")).toBeNull();
	},
} satisfies Story;

/** `what` replaces "Good" and is shown in title case. */
export const CustomGreeting = {
	args: { what: "have a great", when: "Morning", who: "John" },
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).getByTestId("greeting")).toHaveTextContent("Have a Great Morning");
	},
} satisfies Story;

/** A name that does not fit is cut to one line. */
export const LongName = {
	args: {
		icon: IconSun,
		when: "Afternoon",
		who: "Wolfeschlegelsteinhausenbergerdorff Wolfeschlegelsteinhausenbergerdorff Senior",
	},
	decorators: [
		(Story) => (
			<div style={{ width: 280 }}>
				<Story />
			</div>
		),
	],
	play: async ({ canvasElement }) => {
		const title = within(canvasElement).getByRole("heading");

		// One line: the text is not wrapped and the overflow is cut with an ellipsis.
		const style = getComputedStyle(title);
		await expect(style.whiteSpace).toBe("nowrap");
		await expect(style.textOverflow).toBe("ellipsis");
		await expect(title.scrollWidth).toBeGreaterThan(title.clientWidth);
	},
} satisfies Story;
