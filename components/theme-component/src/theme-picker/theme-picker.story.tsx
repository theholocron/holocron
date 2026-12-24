import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect } from "storybook/test";

import { TEST_IN_SEASON, TEST_PACKS, TestProviders } from "../testing/tamagui";
import type { ThemePrefs } from "../theme-prefs/theme-prefs.type";
import { DEFAULT_PREFS } from "../theme-prefs/theme-prefs.utils";
import { ThemePicker, type ThemePickerProps } from "./theme-picker";

// The picker is controlled, so each story keeps the preferences the way an app would.
function Controlled(props: Omit<ThemePickerProps, "onChange" | "onSave" | "prefs"> & { prefs?: ThemePrefs }) {
	const [prefs, setPrefs] = useState(props.prefs ?? DEFAULT_PREFS);

	return <ThemePicker {...props} onChange={setPrefs} onSave={setPrefs} prefs={prefs} />;
}

const meta = {
	args: { limit: 2, packs: TEST_PACKS },
	component: Controlled,
	decorators: [
		(Story) => (
			<TestProviders>
				<div style={{ height: 520, width: 320 }}>
					<Story />
				</div>
			</TestProviders>
		),
	],
	title: "Theme/ThemePicker",
} satisfies Meta<typeof Controlled>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Closed: a button. Pressing it opens the panel of modes and schemes. */
export const Default = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Theme" }));

		await expect(canvas.getByRole("dialog", { name: "Choose a theme" })).toBeVisible();
		await expect(canvas.getByRole("button", { name: "Light" })).toHaveAttribute("aria-pressed", "true");
	},
} satisfies Story;

/** Picking a scheme marks it, and saving it moves it into the saved list and uses a place. */
export const SaveAScheme = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Theme" }));
		await userEvent.click(canvas.getByRole("button", { name: "Ocean" }));
		await userEvent.click(canvas.getByRole("button", { name: "Save" }));

		await expect(canvas.getByRole("button", { name: "Ocean · saved" })).toHaveAttribute("aria-pressed", "true");
		await expect(canvas.getByRole("button", { name: "Unsave" })).toBeVisible();
		await expect(canvas.getByText("1 of 2 saved themes used")).toBeVisible();
	},
} satisfies Story;

/** With every place used, Save is off until a saved scheme is let go. */
export const NoRoom = {
	args: { limit: 1, prefs: { mode: "light", saved: ["ocean"], selection: "halloween" } },
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Theme" }));

		await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
	},
} satisfies Story;

/** A scheme in season is offered at the top, whatever is saved. */
export const InSeason = {
	args: { inSeason: [TEST_IN_SEASON] },
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Theme" }));

		await expect(canvas.getByRole("button", { name: "Winter Holidays · in season" })).toBeVisible();
	},
} satisfies Story;
