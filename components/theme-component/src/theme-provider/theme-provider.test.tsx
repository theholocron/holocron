import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PENDING_ATTR } from "../system-scheme/system-scheme.utils";
import { TEST_PACKS, TestProviders } from "../testing/tamagui";
import type { ThemePrefs } from "../theme-prefs/theme-prefs.type";
import { DEFAULT_PREFS, parsePrefs, seedSelection } from "../theme-prefs/theme-prefs.utils";
import { useThemePrefs } from "./theme-context";
import { ThemeProvider } from "./theme-provider";

function Controls() {
	const { prefs, replace, update } = useThemePrefs();

	return (
		<>
			<output data-testid="prefs">{JSON.stringify(prefs)}</output>
			<button onClick={() => update({ ...prefs, selection: "halloween" })}>pick</button>
			<button onClick={() => update((previous) => ({ ...previous, mode: "dark" }))}>dark</button>
			<button onClick={() => replace({ ...DEFAULT_PREFS, selection: "ocean" })}>replace</button>
			<button onClick={() => update({ ...prefs, selection: seedSelection("abc1") })}>seed</button>
		</>
	);
}

const mount = (initialPrefs: ThemePrefs = DEFAULT_PREFS, onChange?: (prefs: ThemePrefs) => void) =>
	render(
		<TestProviders>
			<ThemeProvider
				initialPrefs={initialPrefs}
				onChange={onChange}
				packs={TEST_PACKS}
				schemeCookie="provider-scheme"
				themeCookie="provider-theme"
			>
				<Controls />
			</ThemeProvider>
		</TestProviders>
	);

const shown = () => JSON.parse(screen.getByTestId("prefs").textContent) as ThemePrefs;
const cookie = () =>
	document.cookie
		.split("; ")
		.find((each) => each.startsWith("provider-theme="))
		?.split("=")[1];

describe("ThemeProvider", () => {
	afterEach(() => {
		document.cookie = "provider-theme=; path=/; max-age=0";
		document.cookie = "provider-scheme=; path=/; max-age=0";
		document.documentElement.removeAttribute(PENDING_ATTR);
		vi.unstubAllGlobals();
	});

	it("applies the chosen scheme to what is below it", () => {
		const { container } = mount({ ...DEFAULT_PREFS, selection: "halloween" });

		expect(container.querySelector("[data-theme-pack]")).toHaveAttribute("data-theme-pack", "halloween");
	});

	it("changes the scheme, writes the cookie and tells onChange", async () => {
		const onChange = vi.fn((_prefs: ThemePrefs) => {});
		const { container } = mount(DEFAULT_PREFS, onChange);

		await userEvent.click(screen.getByText("pick"));

		expect(container.querySelector("[data-theme-pack]")).toHaveAttribute("data-theme-pack", "halloween");
		expect(shown().selection).toBe("halloween");
		expect(onChange).toHaveBeenCalledExactlyOnceWith({ ...DEFAULT_PREFS, selection: "halloween" });
		expect(parsePrefs(cookie(), TEST_PACKS).selection).toBe("halloween");
	});

	it("lets two changes in a row both land", async () => {
		mount();

		await userEvent.click(screen.getByText("pick"));
		await userEvent.click(screen.getByText("dark"));

		expect(shown()).toEqual({ mode: "dark", selection: "halloween", saved: [] });
	});

	it("takes preferences from elsewhere without telling onChange", async () => {
		const onChange = vi.fn((_prefs: ThemePrefs) => {});
		mount(DEFAULT_PREFS, onChange);

		await userEvent.click(screen.getByText("replace"));

		expect(shown().selection).toBe("ocean");
		expect(onChange).not.toHaveBeenCalled();
		expect(parsePrefs(cookie(), TEST_PACKS).selection).toBe("ocean");
	});

	it("lays a seeded scheme on as CSS variables, and uses the default theme", async () => {
		const { container } = mount();

		await userEvent.click(screen.getByText("seed"));

		const wrapper = container.querySelector<HTMLElement>("[data-theme-pack]");
		expect(wrapper?.getAttribute("data-theme-pack")).toMatch(/^seed-/);
		expect(wrapper?.style.getPropertyValue("--background")).toMatch(/^#[0-9A-F]{6}$/i);
	});

	it("follows the system scheme in system mode", () => {
		vi.stubGlobal("matchMedia", () => ({
			addEventListener: () => {},
			matches: true,
			removeEventListener: () => {},
		}));
		document.documentElement.setAttribute(PENDING_ATTR, "");

		mount({ ...DEFAULT_PREFS, mode: "system" });

		expect(document.documentElement).not.toHaveAttribute(PENDING_ATTR);
		expect(document.cookie).toContain("provider-scheme=dark");
	});

	it("says so when a component asks for the preferences outside a provider", () => {
		const error = vi.spyOn(console, "error").mockImplementation(() => {});

		expect(() => render(<Controls />)).toThrow(/inside <ThemeProvider>/);

		error.mockRestore();
	});
});
