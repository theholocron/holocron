import { describe, expect, it } from "vitest";

import { defineAssets, resolveAsset } from "./index";

describe("defineAssets", () => {
	it("returns the registry with literal paths, frozen", () => {
		const assets = defineAssets({ v0: { logo: { svg: "v0/logo/logo.svg" }, banner: "v0/banner.png" } });
		const svg: "v0/logo/logo.svg" = assets.v0.logo.svg;
		expect(svg).toBe("v0/logo/logo.svg");
		expect(Object.isFrozen(assets.v0.logo)).toBe(true);
	});

	it("accepts several versions", () => {
		expect(Object.keys(defineAssets({ v0: { a: "a.svg" }, v1: { a: "b.svg" } }))).toEqual(["v0", "v1"]);
	});

	it("rejects a top-level key that is not a version", () => {
		expect(() => defineAssets({ logo: { svg: "a.svg" } } as never)).toThrow(/Invalid asset version "logo"/);
	});

	it.each(["", "/abs/logo.svg", "https://example.com/logo.svg", "../logo.svg", "a/../../logo.svg"])(
		"rejects the path %j",
		(path) => {
			expect(() => defineAssets({ v0: { logo: { svg: path } } })).toThrow(/Invalid asset path at v0\.logo\.svg/);
		}
	);
});

describe("resolveAsset", () => {
	it("joins with exactly one slash", () => {
		expect(resolveAsset("https://cdn.example.com/", "/v0/logo.svg")).toBe("https://cdn.example.com/v0/logo.svg");
		expect(resolveAsset("/assets", "v0/logo.svg")).toBe("/assets/v0/logo.svg");
		expect(resolveAsset("/assets//", "//v0/logo.svg")).toBe("/assets/v0/logo.svg");
	});
});
