import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { makeIcon } from "./make-native-icon";
import { nativeIconAccessibility } from "./native-icon.utils";

const propsOf = (container: HTMLElement, part: string): Record<string, unknown> =>
	JSON.parse(container.querySelector(`[data-part="${part}"]`)?.getAttribute("data-props") ?? "{}");

describe("makeIcon (native)", () => {
	const Arrow = makeIcon("arrow", "M0 0h10z");

	it("draws the outline in the 2048 square, at 24 by default, coloured by the colour", () => {
		const { container } = render(<Arrow />);

		expect(propsOf(container, "Svg")).toMatchObject({
			fill: "currentColor",
			height: 24,
			viewBox: "0 0 2048 2048",
			width: 24,
		});
		expect(propsOf(container, "Path")).toEqual({ d: "M0 0h10z" });
	});

	it("has a display name for the dev tools", () => {
		expect(Arrow.displayName).toBe("Icon(arrow)");
	});

	it("takes the size and the colour", () => {
		const { container } = render(<Arrow color="#c00" size={32} />);

		expect(propsOf(container, "Svg")).toMatchObject({ color: "#c00", height: 32, width: 32 });
	});

	it("passes any other prop to the svg", () => {
		const { container } = render(<Arrow testID="go" />);

		expect(propsOf(container, "Svg")).toMatchObject({ testID: "go" });
	});

	it("is hidden from assistive technology without a name", () => {
		const { container } = render(<Arrow />);

		expect(propsOf(container, "Svg")).toMatchObject({
			accessibilityElementsHidden: true,
			accessible: false,
			importantForAccessibility: "no-hide-descendants",
		});
		expect(propsOf(container, "Svg")).not.toHaveProperty("accessibilityLabel");
	});

	it("is an image with the name of the title", () => {
		const { container } = render(<Arrow title="Go" />);
		const props = propsOf(container, "Svg");

		expect(props).toMatchObject({ accessibilityLabel: "Go", accessibilityRole: "image", accessible: true });
		expect(props).not.toHaveProperty("title");
		expect(props).not.toHaveProperty("importantForAccessibility");
	});

	it("is an image with the accessibilityLabel, which wins over the title", () => {
		const { container } = render(<Arrow accessibilityLabel="Next" title="Go" />);

		expect(propsOf(container, "Svg")).toMatchObject({ accessibilityLabel: "Next", accessibilityRole: "image" });
	});
});

describe("nativeIconAccessibility", () => {
	it("treats an empty name as no name", () => {
		expect(nativeIconAccessibility("", "")).toMatchObject({ accessible: false });
	});
});
