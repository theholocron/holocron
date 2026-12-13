import { render } from "@testing-library/react";
import { Provider } from "@theholocron/holocron-adapter-tamagui";
import { describe, expect, it } from "vitest";

import { makeTamaguiIcon } from "./make-tamagui-icon";
import { TamaguiIcon } from "./tamagui-icon";

const Arrow = makeTamaguiIcon("arrow", "M0 0h10z");
const colorOf = (container: HTMLElement) => container.querySelector("svg")?.getAttribute("color");

describe("TamaguiIcon", () => {
	it("resolves a theme token to the colour of the light theme", () => {
		const { container } = render(<TamaguiIcon color="$color10" name="cursor" set="standard" />, {
			wrapper: Provider,
		});

		expect(colorOf(container)).toMatch(/^(#|rgb|hsl)/);
	});

	it("follows the theme: dark gives another colour than light", () => {
		const light = render(<TamaguiIcon color="$color10" name="cursor" set="standard" />, { wrapper: Provider });
		const lightColor = colorOf(light.container);
		light.unmount();
		const dark = render(
			<Provider defaultTheme="dark">
				<TamaguiIcon color="$color10" name="cursor" set="standard" />
			</Provider>
		);

		expect(colorOf(dark.container)).toBeTruthy();
		expect(colorOf(dark.container)).not.toBe(lightColor);
	});

	it("passes a plain CSS colour through", () => {
		const { container } = render(<TamaguiIcon color="red" name="cursor" set="standard" />, { wrapper: Provider });

		expect(colorOf(container)).toBe("red");
	});

	it("keeps the text colour when no colour is given, and for a token the theme lacks", () => {
		const none = render(<TamaguiIcon name="cursor" set="standard" />, { wrapper: Provider });
		const missing = render(<TamaguiIcon color="$nope" name="cursor" set="standard" />, { wrapper: Provider });

		expect(colorOf(none.container)).toBeNull();
		expect(colorOf(missing.container)).toBeNull();
	});

	it("resolves a size token to pixels, and passes pixels and CSS lengths through", () => {
		const token = render(<TamaguiIcon name="cursor" set="standard" size="$4" />, { wrapper: Provider });
		const pixels = render(<TamaguiIcon name="cursor" set="standard" size={24} />, { wrapper: Provider });
		const length = render(<TamaguiIcon name="cursor" set="standard" size="2em" />, { wrapper: Provider });
		const width = (view: { container: HTMLElement }) => view.container.querySelector("svg")?.getAttribute("width");

		expect(Number(width(token))).toBeGreaterThan(0);
		expect(width(token)).toBe(token.container.querySelector("svg")?.getAttribute("height"));
		expect(width(pixels)).toBe("24");
		expect(width(length)).toBe("2em");
	});

	it("falls back to 1em for a size token that does not exist", () => {
		const { container } = render(<TamaguiIcon name="cursor" set="standard" size="$nope" />, { wrapper: Provider });

		expect(container.querySelector("svg")).toHaveAttribute("width", "1em");
	});

	it("keeps the accessibility props of the plain icon", () => {
		const decorative = render(<TamaguiIcon name="cursor" set="standard" />, { wrapper: Provider });
		const named = render(<TamaguiIcon name="cursor" set="standard" title="Go" />, { wrapper: Provider });

		expect(decorative.container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
		expect(named.container.querySelector("svg")).toHaveAccessibleName("Go");
		expect(named.container.querySelector("use")).toHaveAttribute("href", "#ss-standard-cursor");
	});
});

describe("makeTamaguiIcon", () => {
	it("draws the outline of makeIcon, with token colour and size", () => {
		const { container } = render(<Arrow color="$color10" size="$4" title="Go" />, { wrapper: Provider });
		const svg = container.querySelector("svg");

		expect(svg?.querySelector("path")).toHaveAttribute("d", "M0 0h10z");
		expect(svg).toHaveAttribute("viewBox", "0 0 2048 2048");
		expect(svg?.getAttribute("color")).toMatch(/^(#|rgb|hsl)/);
		expect(Number(svg?.getAttribute("width"))).toBeGreaterThan(0);
		expect(svg).toHaveAccessibleName("Go");
	});

	it("is decorative without a name, and passes other props to the svg", () => {
		const { container } = render(<Arrow className="x" color="blue" size={16} />, { wrapper: Provider });
		const svg = container.querySelector("svg");

		expect(svg).toHaveAttribute("aria-hidden", "true");
		expect(svg).toHaveClass("x");
		expect(svg).toHaveAttribute("color", "blue");
		expect(svg).toHaveAttribute("width", "16");
	});

	it("has a display name for the dev tools", () => {
		expect(Arrow.displayName).toBe("TamaguiIcon(arrow)");
	});
});
