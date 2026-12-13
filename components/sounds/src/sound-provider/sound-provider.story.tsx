import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { useSound } from "../use-sound";
import { SoundProvider } from "./sound-provider";

/** A button that plays a sound when it is clicked, to hear the provider's settings. */
function SoundButton(props: { label: string; name: Parameters<typeof useSound>[0] }) {
	const play = useSound(props.name);
	return (
		<button onClick={play} type="button">
			{props.label}
		</button>
	);
}

const meta = {
	args: {
		children: <SoundButton label="Click for a sound" name="ps5-snappy" />,
		enabled: true,
		volume: 0.3,
	},
	argTypes: {
		baseUrl: {
			control: "text",
			description: "Where the samples are fetched from; leave empty for the library's CDN",
		},
		enabled: { control: "boolean", description: "Whether sounds play; bind it to the user's own setting" },
		volume: { control: { max: 1, min: 0, step: 0.05, type: "range" }, description: "From 0 to 1" },
	},
	component: SoundProvider,
	title: "Sounds/SoundProvider",
} satisfies Meta<typeof SoundProvider>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Sounds on, quietly: click the button to hear one (it needs a click, a browser blocks audio before a gesture). */
export const On = {
	play: async ({ canvas }) => {
		await expect(canvas.getByRole("button", { name: "Click for a sound" })).toBeEnabled();
	},
} satisfies Story;

/** Sounds off: the same button, silent. This is also what a component does with no provider at all. */
export const Off = {
	args: { enabled: false },
	play: async ({ canvas }) => {
		await expect(canvas.getByRole("button", { name: "Click for a sound" })).toBeEnabled();
	},
} satisfies Story;
