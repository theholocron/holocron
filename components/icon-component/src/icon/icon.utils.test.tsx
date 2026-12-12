import { CANVAS, ID_PREFIX, symbolId } from "@theholocron/symbolset-icons";
import { describe, expect, it } from "vitest";

import { iconAccessibility, iconHref } from "./icon.utils";

describe("symbolId", () => {
	it("joins the prefix, the set and the name", () => {
		expect(symbolId("standard", "check")).toBe("ss-standard-check");
		expect(symbolId("glyphish-filled", "a")).toBe(`${ID_PREFIX}glyphish-filled-a`);
	});

	it("names the square the icons are drawn on", () => {
		expect(CANVAS).toBe(2048);
	});
});

describe("iconHref", () => {
	it("is a fragment for a sprite in the page", () => {
		expect(iconHref("standard", "check")).toBe("#ss-standard-check");
	});

	it("is the sprite file plus a fragment for an external sprite", () => {
		expect(iconHref("standard", "check", "/sprites/standard.svg")).toBe("/sprites/standard.svg#ss-standard-check");
	});
});

describe("iconAccessibility", () => {
	const none = { ariaLabel: undefined, ariaLabelledBy: undefined, title: undefined, titleId: "t" };

	it("hides an icon with no name", () => {
		expect(iconAccessibility(none)).toEqual({ "aria-hidden": true });
	});

	it("makes a titled icon an image labelled by its <title>", () => {
		expect(iconAccessibility({ ...none, title: "Saved" })).toEqual({ "aria-labelledby": "t", role: "img" });
	});

	it("keeps the caller's aria-labelledby over the <title>", () => {
		expect(iconAccessibility({ ...none, ariaLabelledBy: "other", title: "Saved" })).toEqual({
			"aria-labelledby": "other",
			role: "img",
		});
	});

	it.each([
		["an aria-label", { ariaLabel: "Saved" }],
		["an aria-labelledby", { ariaLabelledBy: "x" }],
	])("makes an icon with %s an image", (_, sources) => {
		expect(iconAccessibility({ ...none, ...sources })).toEqual({ role: "img" });
	});
});
