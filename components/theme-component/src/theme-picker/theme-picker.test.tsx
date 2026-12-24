import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TEST_PACKS, TestProviders } from "../testing/tamagui";
import type { ThemePrefs } from "../theme-prefs/theme-prefs.type";
import { DEFAULT_PREFS } from "../theme-prefs/theme-prefs.utils";
import { ThemePicker, type ThemePickerProps } from "./theme-picker";

const winter = TEST_PACKS.find((pack) => pack.id === "winter-holidays")!;

function setup(props: Partial<ThemePickerProps> = {}) {
	const onChange = vi.fn((_prefs: ThemePrefs) => {});
	const onSave = vi.fn((_prefs: ThemePrefs) => {});
	render(
		<TestProviders>
			<ThemePicker
				limit={2}
				onChange={onChange}
				onSave={onSave}
				packs={TEST_PACKS}
				prefs={DEFAULT_PREFS}
				{...props}
			/>
		</TestProviders>
	);
	return { onChange, onSave };
}

const open = () => userEvent.click(screen.getByRole("button", { name: "Theme" }));

describe("ThemePicker", () => {
	it("is closed until the button is pressed", async () => {
		setup();
		const button = screen.getByRole("button", { name: "Theme" });
		expect(button).toHaveAttribute("aria-expanded", "false");
		expect(screen.queryByRole("dialog")).toBeNull();

		await open();

		expect(button).toHaveAttribute("aria-expanded", "true");
		expect(screen.getByRole("dialog", { name: "Choose a theme" })).toBeVisible();

		await open();

		expect(screen.queryByRole("dialog")).toBeNull();
	});

	it("takes the text of the button from a prop", () => {
		setup({ label: "Colours" });

		expect(screen.getByRole("button", { name: "Colours" })).toBeVisible();
	});

	it("marks the current mode and scheme", async () => {
		setup({ prefs: { mode: "dark", selection: "ocean", saved: ["ocean"] } });
		await open();

		expect(screen.getByRole("button", { name: "Dark" })).toHaveAttribute("aria-pressed", "true");
		expect(screen.getByRole("button", { name: "Light" })).toHaveAttribute("aria-pressed", "false");
		expect(screen.getByRole("button", { name: /^Ocean/ })).toHaveAttribute("aria-pressed", "true");
		expect(screen.getByRole("button", { name: "Ocean · saved" })).toBeVisible();
	});

	it("reports a mode the person picks", async () => {
		const { onChange } = setup();
		await open();

		await userEvent.click(screen.getByRole("button", { name: "System" }));

		expect(onChange).toHaveBeenCalledExactlyOnceWith({ ...DEFAULT_PREFS, mode: "system" });
	});

	it("reports a scheme the person picks", async () => {
		const { onChange } = setup();
		await open();

		await userEvent.click(screen.getByRole("button", { name: "Halloween" }));

		expect(onChange).toHaveBeenCalledExactlyOnceWith({ ...DEFAULT_PREFS, selection: "halloween" });
	});

	it("lists the schemes in season on top, marked", async () => {
		setup({ inSeason: [winter] });
		await open();

		expect(screen.getByRole("button", { name: "Winter Holidays · in season" })).toBeVisible();
		expect(screen.getAllByRole("button", { name: /Winter Holidays/ })).toHaveLength(1);
	});

	it("shuffles a new scheme from a seed", async () => {
		const { onChange } = setup();
		await open();

		await userEvent.click(screen.getByRole("button", { name: "Shuffle" }));

		const [next] = onChange.mock.calls[0]!;
		expect(next.selection).toMatch(/^seed:[a-z0-9]+$/);
	});

	it("shows a shuffled scheme that is not saved yet", async () => {
		setup({ prefs: { ...DEFAULT_PREFS, selection: "seed:abc1" } });
		await open();

		expect(screen.getByRole("button", { name: "Shuffled · not saved" })).toBeVisible();
	});

	it("saves the current scheme", async () => {
		const { onSave } = setup({ prefs: { ...DEFAULT_PREFS, selection: "ocean" } });
		await open();

		await userEvent.click(screen.getByRole("button", { name: "Save" }));

		expect(onSave).toHaveBeenCalledExactlyOnceWith({ ...DEFAULT_PREFS, selection: "ocean", saved: ["ocean"] });
	});

	it("unsaves a saved scheme, even when there is no room", async () => {
		const { onSave } = setup({
			limit: 1,
			prefs: { ...DEFAULT_PREFS, selection: "ocean", saved: ["ocean"] },
		});
		await open();

		const button = screen.getByRole("button", { name: "Unsave" });
		expect(button).toBeEnabled();

		await userEvent.click(button);

		expect(onSave).toHaveBeenCalledExactlyOnceWith({ ...DEFAULT_PREFS, selection: "ocean", saved: [] });
	});

	it("turns Save off when there is no room", async () => {
		setup({ limit: 1, prefs: { ...DEFAULT_PREFS, selection: "halloween", saved: ["ocean"] } });
		await open();

		expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
		expect(screen.getByText("1 of 1 saved themes used")).toBeVisible();
	});

	it("lets the app decide that a scheme does not use a place", async () => {
		setup({
			canSave: true,
			limit: 1,
			prefs: { ...DEFAULT_PREFS, selection: "winter-holidays", saved: ["ocean"] },
			slotsUsed: 1,
		});
		await open();

		expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
	});

	it("says how many of the places are used", async () => {
		setup({ limit: 5, prefs: { ...DEFAULT_PREFS, saved: ["ocean", "halloween"] }, slotsUsed: 1 });
		await open();

		expect(screen.getByText("1 of 5 saved themes used")).toBeVisible();
	});

	it("leaves out the list of the other schemes when there is none", async () => {
		setup({ packs: [TEST_PACKS[0]!] });
		await open();

		expect(screen.queryByText("More themes")).toBeNull();
	});
});
