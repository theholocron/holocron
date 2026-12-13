import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SoundPreferenceProvider } from "../sound-preference";
import { SoundToggle, type SoundToggleProps } from "./sound-toggle";

vi.mock("button-sounds", () => ({ press: vi.fn(), setPath: vi.fn() }));

function system(settings: { reducedMotion?: boolean; saveData?: boolean }) {
	vi.spyOn(window, "matchMedia").mockImplementation(((query: string) => ({
		matches: settings.reducedMotion === true,
		media: query,
	})) as never);
	Object.defineProperty(navigator, "connection", {
		configurable: true,
		value: { saveData: settings.saveData === true },
	});
}

function mount(props: SoundToggleProps = {}) {
	return render(
		<SoundPreferenceProvider>
			<SoundToggle {...props} />
		</SoundPreferenceProvider>
	);
}

const sound = () => screen.getByRole("switch", { name: "Sound" });

beforeEach(() => {
	window.localStorage.clear();
	system({});
});

afterEach(() => {
	vi.restoreAllMocks();
	Reflect.deleteProperty(navigator, "connection");
});

describe("SoundToggle", () => {
	it("is a switch named by its label, off by default, with its state in text", () => {
		mount();
		expect(sound()).toHaveAttribute("aria-checked", "false");
		expect(sound()).not.toHaveAttribute("aria-disabled");
		expect(sound()).toHaveAccessibleDescription("Off");
		expect(screen.getByRole("button", { name: "Follow system" })).toHaveAttribute("aria-pressed", "true");
	});

	it("takes its own labels and class", () => {
		const { container } = mount({ className: "mine", label: "Interface sounds", systemLabel: "Automatic" });
		expect(screen.getByRole("switch", { name: "Interface sounds" })).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Automatic" })).toBeInTheDocument();
		expect(container.querySelector(".mine")).not.toBeNull();
	});

	it("turns on and off with a click, and keeps the choice", async () => {
		mount();
		await userEvent.click(sound());
		expect(sound()).toHaveAttribute("aria-checked", "true");
		expect(sound()).toHaveAccessibleDescription("On");
		expect(window.localStorage.getItem("holocron-sound")).toBe("on");
		expect(screen.getByRole("button", { name: "Follow system" })).toHaveAttribute("aria-pressed", "false");

		await userEvent.click(sound());
		expect(sound()).toHaveAttribute("aria-checked", "false");
		expect(window.localStorage.getItem("holocron-sound")).toBe("off");
	});

	it("works from the keyboard with Space and Enter", async () => {
		mount();
		await userEvent.tab();
		expect(sound()).toHaveFocus();

		await userEvent.keyboard(" ");
		expect(sound()).toHaveAttribute("aria-checked", "true");
		await userEvent.keyboard("{Enter}");
		expect(sound()).toHaveAttribute("aria-checked", "false");
	});

	it("goes back to following the system", async () => {
		mount();
		await userEvent.click(sound());
		await userEvent.click(screen.getByRole("button", { name: "Follow system" }));
		expect(window.localStorage.getItem("holocron-sound")).toBe("system");
		expect(screen.getByRole("button", { name: "Follow system" })).toHaveAttribute("aria-pressed", "true");
	});

	it("says reduced motion turned sound off, and does nothing when pressed", async () => {
		system({ reducedMotion: true });
		mount();
		expect(sound()).toHaveAttribute("aria-checked", "false");
		expect(sound()).toHaveAttribute("aria-disabled", "true");
		expect(sound()).toHaveAccessibleDescription(/reduced motion/);

		await userEvent.click(sound());
		expect(window.localStorage.getItem("holocron-sound")).toBeNull();
		expect(sound()).toHaveAttribute("aria-checked", "false");
	});

	it("says Save-Data turned sound off, and lets a person turn it on anyway", async () => {
		system({ saveData: true });
		mount();
		expect(sound()).toHaveAttribute("aria-checked", "false");
		expect(sound()).not.toHaveAttribute("aria-disabled");
		expect(sound()).toHaveAccessibleDescription(/save data/);

		await userEvent.click(sound());
		expect(sound()).toHaveAttribute("aria-checked", "true");
		expect(sound()).toHaveAccessibleDescription("On");
	});
});
