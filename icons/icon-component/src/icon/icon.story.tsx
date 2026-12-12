import type { Meta, StoryObj } from "@storybook/react-vite";
import { Crosshair, Cursor, sprite } from "@theholocron/symbolset-icons/standard";
import { expect } from "storybook/test";

import { Icon } from "./icon";
import { makeIcon } from "./make-icon";
import { SpriteSheet } from "./sprite-sheet";

// The stories draw the `standard` set, loaded the way an application loads one.
const Arrow = makeIcon("cursor", Cursor);
const Box = makeIcon("crosshair", Crosshair);

const meta = {
	args: { name: "cursor", set: "standard", size: 48 },
	component: Icon<"standard">,
	decorators: [
		(Story) => (
			<>
				<SpriteSheet sprite={sprite} />
				<Story />
			</>
		),
	],
	title: "Icons/Icon",
} satisfies Meta<typeof Icon<"standard">>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The default icon is decoration: hidden from assistive technology, the size of the text around it. */
export const Decorative = {
	args: { size: undefined },
	play: async ({ canvasElement }) => {
		const svg = canvasElement.querySelector("svg:not([height='0'])");

		await expect(svg).toHaveAttribute("aria-hidden", "true");
		await expect(svg).toHaveAttribute("height", "1em");
		await expect(svg?.querySelector("use")).toHaveAttribute("href", "#ss-standard-cursor");
	},
} satisfies Story;

/** A `title` names the icon: an image with that name. */
export const Named = {
	args: { title: "Go up" },
	play: async ({ canvasElement }) => {
		const svg = canvasElement.querySelector("svg[role='img']");

		await expect(svg).toBeInTheDocument();
		await expect(svg).not.toHaveAttribute("aria-hidden");
		await expect(svg?.querySelector("title")).toHaveTextContent("Go up");
		await expect(svg).toHaveAccessibleName("Go up");
	},
} satisfies Story;

/** `aria-label` names the icon without adding a `<title>` (and its hover tooltip). */
export const Labelled = {
	args: { "aria-label": "Warning" },
	play: async ({ canvasElement }) => {
		const svg = canvasElement.querySelector("svg[role='img']");

		await expect(svg).toHaveAccessibleName("Warning");
		await expect(svg?.querySelector("title")).toBeNull();
	},
} satisfies Story;

/** The icon takes the text colour: set `color` on it or on a parent. */
export const CurrentColor = {
	args: { style: { color: "rgb(200, 0, 0)" } },
	play: async ({ canvasElement }) => {
		const svg = canvasElement.querySelector("svg[role], svg[aria-hidden='true']:not([height='0'])");

		await expect(svg).toHaveAttribute("fill", "currentColor");
		await expect(svg && getComputedStyle(svg).color).toBe("rgb(200, 0, 0)");
	},
} satisfies Story;

/** A number is pixels; a string is any CSS length. */
export const Sizes = {
	render: (args) => (
		<div style={{ alignItems: "center", display: "flex", gap: 16 }}>
			<Icon {...args} size={16} />
			<Icon {...args} size={32} />
			<Icon {...args} size="4rem" />
		</div>
	),
	play: async ({ canvasElement }) => {
		const sizes = [...canvasElement.querySelectorAll("svg:not([height='0'])")].map((svg) =>
			svg.getAttribute("width")
		);

		await expect(sizes).toEqual(["16", "32", "4rem"]);
	},
} satisfies Story;

/** `spriteUrl` points at a sprite file served from the same origin, instead of one inlined in the page. */
export const ExternalSprite = {
	args: { spriteUrl: "/sprites/standard.svg" },
	play: async ({ canvasElement }) => {
		await expect(canvasElement.querySelector("use")).toHaveAttribute(
			"href",
			"/sprites/standard.svg#ss-standard-cursor"
		);
	},
} satisfies Story;

/** One icon's own component draws its outline itself, so it needs no sprite on the page. */
export const OwnComponent = {
	render: () => (
		<div style={{ display: "flex", gap: 16 }}>
			<Arrow size={48} />
			<Box size={48} title="A box" />
		</div>
	),
	play: async ({ canvasElement }) => {
		await expect(canvasElement.querySelectorAll("svg:not([height='0']) path")).toHaveLength(2);
		await expect(canvasElement.querySelector("svg[role='img']")).toHaveAccessibleName("A box");
	},
} satisfies Story;
