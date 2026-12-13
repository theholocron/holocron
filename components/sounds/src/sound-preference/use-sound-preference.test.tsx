import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSound } from "../use-sound";
import { SoundPreferenceProvider, useSoundPreference } from "./use-sound-preference";

const { press, setPath } = vi.hoisted(() => ({ press: vi.fn(), setPath: vi.fn() }));
vi.mock("button-sounds", () => ({ press, setPath }));

type Listener = () => void;

/** A matchMedia whose reduced-motion answer can change, and tells its listeners when it does. */
function fakeSystem(initial: { reducedMotion?: boolean; saveData?: boolean } = {}) {
	const state = { reducedMotion: initial.reducedMotion === true, saveData: initial.saveData === true };
	const mediaListeners = new Set<Listener>();
	const connectionListeners = new Set<Listener>();
	vi.spyOn(window, "matchMedia").mockImplementation(((query: string) => ({
		addEventListener: (_type: string, listener: Listener) => mediaListeners.add(listener),
		get matches() {
			return state.reducedMotion;
		},
		media: query,
		removeEventListener: (_type: string, listener: Listener) => mediaListeners.delete(listener),
	})) as never);
	Object.defineProperty(navigator, "connection", {
		configurable: true,
		value: {
			addEventListener: (_type: string, listener: Listener) => connectionListeners.add(listener),
			get saveData() {
				return state.saveData;
			},
			removeEventListener: (_type: string, listener: Listener) => connectionListeners.delete(listener),
		},
	});
	return {
		setReducedMotion(value: boolean) {
			state.reducedMotion = value;
			act(() => mediaListeners.forEach((listener) => listener()));
		},
		setSaveData(value: boolean) {
			state.saveData = value;
			act(() => connectionListeners.forEach((listener) => listener()));
		},
	};
}

function Probe() {
	const { choice, enabled, reason, setChoice } = useSoundPreference();
	const play = useSound("ps5-snappy");
	return (
		<div>
			<output data-testid="state">{`${choice}|${enabled}|${reason ?? "none"}`}</output>
			<button onClick={() => setChoice("on")} type="button">
				on
			</button>
			<button onClick={() => setChoice("off")} type="button">
				off
			</button>
			<button onClick={() => setChoice("system")} type="button">
				system
			</button>
			<button onClick={play} type="button">
				play
			</button>
		</div>
	);
}

const state = () => screen.getByTestId("state").textContent;

function mount(props: Partial<React.ComponentProps<typeof SoundPreferenceProvider>> = {}) {
	return render(
		<SoundPreferenceProvider {...props}>
			<Probe />
		</SoundPreferenceProvider>
	);
}

beforeEach(() => {
	press.mockReset();
	setPath.mockReset();
	window.localStorage.clear();
	fakeSystem();
});

afterEach(() => {
	vi.restoreAllMocks();
	Reflect.deleteProperty(navigator, "connection");
});

describe("SoundPreferenceProvider", () => {
	it("keeps sound off with nothing chosen and nothing detected", () => {
		mount();
		expect(state()).toBe("system|false|none");
	});

	it("turns sound on with `defaultEnabled`", () => {
		mount({ defaultEnabled: true });
		expect(state()).toBe("system|true|none");
	});

	it("keeps the choice in localStorage and reads it back", async () => {
		const first = mount();
		await userEvent.click(screen.getByText("on"));
		expect(state()).toBe("on|true|none");
		expect(window.localStorage.getItem("holocron-sound")).toBe("on");
		first.unmount();

		mount();
		expect(state()).toBe("on|true|none");
	});

	it("uses the storage key it is given", async () => {
		mount({ storageKey: "my-sound" });
		await userEvent.click(screen.getByText("off"));
		expect(window.localStorage.getItem("my-sound")).toBe("off");
	});

	it("ignores a stored value that is not a choice", () => {
		window.localStorage.setItem("holocron-sound", "loud");
		mount();
		expect(state()).toBe("system|false|none");
	});

	it("follows another tab's storage event, and ignores another key", () => {
		mount();
		window.localStorage.setItem("holocron-sound", "on");
		act(() => {
			window.dispatchEvent(new StorageEvent("storage", { key: "holocron-sound" }));
		});
		expect(state()).toBe("on|true|none");

		window.localStorage.setItem("holocron-sound", "off");
		act(() => {
			window.dispatchEvent(new StorageEvent("storage", { key: "other" }));
		});
		expect(state()).toBe("on|true|none");

		window.localStorage.clear();
		act(() => {
			window.dispatchEvent(new StorageEvent("storage", { key: null }));
		});
		expect(state()).toBe("system|false|none");
	});

	it("keeps the choice in memory when localStorage throws", async () => {
		vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
			throw new Error("blocked");
		});
		vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
			throw new Error("blocked");
		});
		mount({ storageKey: "memory-only" });
		expect(state()).toBe("system|false|none");

		await userEvent.click(screen.getByText("on"));
		expect(state()).toBe("on|true|none");
	});

	it("turns sound off under reduced motion, whatever was chosen, and says why", async () => {
		const system = fakeSystem({ reducedMotion: true });
		mount({ defaultEnabled: true });
		expect(state()).toBe("system|false|reduced-motion");

		await userEvent.click(screen.getByText("on"));
		expect(state()).toBe("on|false|reduced-motion");

		await userEvent.click(screen.getByText("off"));
		expect(state()).toBe("off|false|none");

		system.setReducedMotion(false);
		await userEvent.click(screen.getByText("on"));
		expect(state()).toBe("on|true|none");
	});

	it("follows a live change of reduced motion", () => {
		const system = fakeSystem();
		mount({ defaultEnabled: true });
		expect(state()).toBe("system|true|none");

		system.setReducedMotion(true);
		expect(state()).toBe("system|false|reduced-motion");
		system.setReducedMotion(false);
		expect(state()).toBe("system|true|none");
	});

	it("turns sound off under Save-Data with `system`, but lets an explicit `on` win", async () => {
		const system = fakeSystem({ saveData: true });
		mount({ defaultEnabled: true });
		expect(state()).toBe("system|false|save-data");

		await userEvent.click(screen.getByText("on"));
		expect(state()).toBe("on|true|none");

		await userEvent.click(screen.getByText("system"));
		system.setSaveData(false);
		expect(state()).toBe("system|true|none");
	});

	it("works with no matchMedia and no connection API", () => {
		Reflect.deleteProperty(navigator, "connection");
		vi.spyOn(window, "matchMedia").mockImplementation((() => undefined) as never);
		mount({ defaultEnabled: true });
		expect(state()).toBe("system|true|none");
	});

	it("works when a media query has no event methods", () => {
		vi.spyOn(window, "matchMedia").mockImplementation((() => ({ matches: false })) as never);
		Object.defineProperty(navigator, "connection", { configurable: true, value: { saveData: false } });
		mount({ defaultEnabled: true });
		expect(state()).toBe("system|true|none");
	});

	it("gives the sound provider the resolved value", async () => {
		mount();
		await userEvent.click(screen.getByText("play"));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(press).not.toHaveBeenCalled();

		await userEvent.click(screen.getByText("on"));
		await userEvent.click(screen.getByText("play"));
		await vi.waitFor(() => expect(press).toHaveBeenCalledWith("ps5-snappy", { volume: 0.3 }));
	});

	it("passes volume and baseUrl on", async () => {
		mount({ baseUrl: "/s/", defaultEnabled: true, volume: 0.5 });
		await userEvent.click(screen.getByText("play"));
		await vi.waitFor(() => expect(press).toHaveBeenCalledWith("ps5-snappy", { volume: 0.5 }));
		expect(setPath).toHaveBeenCalledWith("/s/");
	});

	it("renders on the server with `system` and the default, touching no browser API", () => {
		const html = renderToString(
			<SoundPreferenceProvider defaultEnabled>
				<Probe />
			</SoundPreferenceProvider>
		);
		expect(html).toContain("system|true|none");
	});
});

describe("useSoundPreference", () => {
	it("throws without a provider", () => {
		vi.spyOn(console, "error").mockImplementation(() => undefined);
		expect(() => render(<Probe />)).toThrow(/SoundPreferenceProvider/);
	});
});
