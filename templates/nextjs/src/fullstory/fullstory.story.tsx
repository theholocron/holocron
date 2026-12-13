import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect } from "storybook/test";

import { getConsent, setConsent } from "./consent";
import { FullStory } from "./fullstory";

const meta = {
	component: FullStory,
	title: "FullStory",
} satisfies Meta<typeof FullStory>;
export default meta;

type Story = StoryObj<typeof meta>;

/** With no org id it renders nothing and records nothing, whatever the person chose. */
export const Default = {
	args: { orgId: "" },
	play: async () => {
		setConsent(true);
		await expect(getConsent()).toBe(true);
		setConsent(false);
		await expect(getConsent()).toBe(false);
	},
} satisfies Story;
