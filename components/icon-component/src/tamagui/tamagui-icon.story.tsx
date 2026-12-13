import type { Meta, StoryObj } from "@storybook/react-vite";
import { Provider } from "@theholocron/holocron-adapter-tamagui";
import { Cursor } from "@theholocron/symbolset-icons/standard";
import { expect } from "storybook/test";

import { makeTamaguiIcon } from "./make-tamagui-icon";
import { TamaguiIcon } from "./tamagui-icon";

const Arrow = makeTamaguiIcon("cursor", Cursor);

const meta = {
	args: { color: "$color10", name: "cursor", set: "standard", size: "$6" },
	argTypes: {
		color: { control: "text", description: "A theme token (`$color10`) or any CSS colour" },
		size: { control: "text", description: "A size token (`$4`), pixels or any CSS length" },
	},
	component: TamaguiIcon<"standard">,
	// The Tamagui provider is this entry's only requirement; the other icon stories have none.
	decorators: [
		(Story) => (
			<Provider>
				<Story />
			</Provider>
		),
	],
	title: "Icons/TamaguiIcon",
} satisfies Meta<typeof TamaguiIcon<"standard">>;
export default meta;
type Story = StoryObj<typeof meta>;

/** `color` and `size` as tokens: resolved in the theme, so the colour follows light and dark. */
export const Tokens = {
	play: async ({ canvasElement }) => {
		const svg = canvasElement.querySelector("svg");

		await expect(svg).toHaveAttribute("aria-hidden", "true");
		await expect(svg?.getAttribute("color")).toMatch(/^(#|rgb|hsl)/);
		await expect(Number(svg?.getAttribute("width"))).toBeGreaterThan(0);
	},
} satisfies Story;

/** A plain CSS colour and pixels pass through unchanged. */
export const Plain = {
	args: { color: "rebeccapurple", size: 48, title: "Go up" },
	play: async ({ canvasElement }) => {
		const svg = canvasElement.querySelector("svg");

		await expect(svg).toHaveAttribute("color", "rebeccapurple");
		await expect(svg).toHaveAttribute("width", "48");
		await expect(svg).toHaveAccessibleName("Go up");
	},
} satisfies Story;

/** The dark theme gives the same token another colour. */
export const Dark = {
	decorators: [
		(Story) => (
			<Provider defaultTheme="dark">
				<Story />
			</Provider>
		),
	],
	play: async ({ canvasElement }) => {
		await expect(canvasElement.querySelector("svg")?.getAttribute("color")).toBeTruthy();
	},
} satisfies Story;

/** One icon's own component, from `makeTamaguiIcon`. */
export const Made = {
	render: (args) => <Arrow color={args.color} size={args.size} title="Pointer" />,
	play: async ({ canvasElement }) => {
		await expect(canvasElement.querySelector("svg")?.querySelector("path")).toBeInTheDocument();
	},
} satisfies Story;
