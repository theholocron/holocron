import { describe, expect, it } from "vitest";

import { contrast } from "./color";
import { completePalette, DEFAULT_DANGER, DEFAULT_SUCCESS, definePack } from "./define";

const core = {
	background: "#ffffff",
	foreground: "#111111",
	primary: "#1f3a8a",
	secondary: "#555555",
	accent: "#e11d48",
	muted: "#eeeeee",
	border: "#cccccc",
};

describe("completePalette", () => {
	it("adds the three derived colours", () => {
		const palette = completePalette(core, "light");

		expect(palette.success).toBe(DEFAULT_SUCCESS.light);
		expect(palette.danger).toBe(DEFAULT_DANGER.light);
		expect(Object.keys(palette).sort()).toEqual([
			"accent",
			"background",
			"border",
			"contrast",
			"danger",
			"foreground",
			"muted",
			"primary",
			"secondary",
			"success",
		]);
	});

	it("takes the dark defaults in dark mode", () => {
		expect(completePalette(core, "dark").success).toBe(DEFAULT_SUCCESS.dark);
	});

	it("picks the contrast colour that reads on the primary", () => {
		expect(completePalette({ ...core, primary: "#1f3a8a" }, "light").contrast).toBe("#ffffff");
		expect(completePalette({ ...core, primary: "#ffe08a" }, "dark").contrast).toBe("#000000");
		for (const primary of ["#1f3a8a", "#ffe08a", "#7cc287"]) {
			const palette = completePalette({ ...core, primary }, "light");

			expect(contrast(palette.contrast, primary)).toBeGreaterThanOrEqual(3);
		}
	});

	it("keeps a colour the palette sets", () => {
		const palette = completePalette(
			{ ...core, contrast: "#123456", success: "#00ff00", danger: "#ff0000" },
			"light"
		);

		expect([palette.contrast, palette.success, palette.danger]).toEqual(["#123456", "#00ff00", "#ff0000"]);
	});
});

describe("definePack", () => {
	it("completes both modes and keeps the rest of the scheme", () => {
		const pack = definePack({ id: "x", name: "X", kind: "custom", isPaid: false, light: core, dark: core });

		expect(pack).toMatchObject({ id: "x", name: "X", kind: "custom", isPaid: false });
		expect(pack.light.success).toBe(DEFAULT_SUCCESS.light);
		expect(pack.dark.success).toBe(DEFAULT_SUCCESS.dark);
	});

	it("leaves a scheme without the optional fields without them", () => {
		const pack = definePack({ id: "x", name: "X", light: core, dark: core });

		expect(pack).not.toHaveProperty("kind");
		expect(pack).not.toHaveProperty("isPaid");
	});
});
