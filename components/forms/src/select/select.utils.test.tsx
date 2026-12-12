import { describe, expect, it } from "vitest";

import { canOfferCreate, filterOptions } from "./select.utils";

const options = ["Cat", "Dog"];

describe("filterOptions", () => {
	it("matches part of an option, ignoring case and outer spaces", () => {
		expect(filterOptions(options, " do ")).toEqual(["Dog"]);
	});

	it("lists everything when the text is exactly an option", () => {
		expect(filterOptions(options, "Dog")).toEqual(options);
	});
});

describe("canOfferCreate", () => {
	it("offers only new, non-blank text", () => {
		expect(canOfferCreate(options, "Emu")).toBe(true);
		expect(canOfferCreate(options, "Dog")).toBe(false);
		expect(canOfferCreate(options, "  ")).toBe(false);
	});
});
