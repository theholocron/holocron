import { render } from "@testing-library/react";
import { sprite } from "@theholocron/symbolset-icons/standard";
import { describe, expect, it } from "vitest";

import { Icon } from "./icon";
import { makeIcon } from "./make-icon";
import { SpriteSheet } from "./sprite-sheet";

describe("makeIcon", () => {
	const Arrow = makeIcon("arrow", "M0 0h10z");

	it("draws the outline in the 2048 square, coloured by the text", () => {
		const { container } = render(<Arrow />);
		const svg = container.querySelector("svg");

		expect(svg).toHaveAttribute("viewBox", "0 0 2048 2048");
		expect(svg).toHaveAttribute("fill", "currentColor");
		expect(svg?.querySelector("path")).toHaveAttribute("d", "M0 0h10z");
	});

	it("has a display name for the dev tools", () => {
		expect(Arrow.displayName).toBe("Icon(arrow)");
	});

	it("passes size, title and any other prop to the svg", () => {
		const { container } = render(<Arrow className="x" size={24} title="Go" />);
		const svg = container.querySelector("svg");

		expect(svg).toHaveAttribute("width", "24");
		expect(svg).toHaveAttribute("height", "24");
		expect(svg).toHaveClass("x");
		expect(svg).toHaveAccessibleName("Go");
	});
});

describe("Icon", () => {
	it("points at the symbol of the sprite", () => {
		const { container } = render(<Icon name="cursor" set="standard" />);

		expect(container.querySelector("use")).toHaveAttribute("href", "#ss-standard-cursor");
	});

	it("resolves against the sprite SpriteSheet renders", () => {
		const { container } = render(
			<>
				<SpriteSheet sprite={sprite} />
				<Icon name="cursor" set="standard" />
			</>
		);

		expect(container.querySelector("symbol#ss-standard-cursor")).toBeInTheDocument();
		expect(container.querySelector("svg[aria-hidden='true'][width='0']")).toBeInTheDocument();
	});

	it("checks the name against the set at type check time", () => {
		// @ts-expect-error "nope" is no icon of the standard set
		const { container } = render(<Icon name="nope" set="standard" />);

		expect(container.querySelector("use")).toHaveAttribute("href", "#ss-standard-nope");
	});

	it("checks the set at type check time", () => {
		// @ts-expect-error "missing" is no loaded set
		const { container } = render(<Icon name="cursor" set="missing" />);

		expect(container.querySelector("use")).toBeInTheDocument();
	});
});
