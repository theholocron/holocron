import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent } from "storybook/test";

import { SoundPreferenceProvider } from "../sound-preference";
import { SoundToggle } from "./sound-toggle";

const meta = {
	argTypes: {
		className: { control: "text", description: "A class for the wrapping element" },
		label: { control: "text", description: "The name of the switch" },
		systemLabel: { control: "text", description: "The name of the button that follows the system" },
	},
	component: SoundToggle,
	decorators: [
		(Story) => (
			<SoundPreferenceProvider storageKey="story-sound">
				<Story />
			</SoundPreferenceProvider>
		),
	],
	title: "Sounds/SoundToggle",
} satisfies Meta<typeof SoundToggle>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Follows the system and starts off, since sound is opt-in. The switch flips the stored choice; no sound plays here. */
export const Default = {
	play: async ({ canvas }) => {
		const sound = canvas.getByRole("switch", { name: "Sound" });
		await userEvent.click(sound);
		await expect(sound).toHaveAttribute("aria-checked", "true");
		await userEvent.click(canvas.getByRole("button", { name: "Follow system" }));
		await expect(canvas.getByRole("button", { name: "Follow system" })).toHaveAttribute("aria-pressed", "true");
	},
} satisfies Story;

/** The same control with its own names. */
export const Labelled = {
	args: { label: "Interface sounds", systemLabel: "Automatic" },
	play: async ({ canvas }) => {
		await expect(canvas.getByRole("switch", { name: "Interface sounds" })).toBeInTheDocument();
	},
} satisfies Story;
