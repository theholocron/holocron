import { describe, expect, it } from "vitest";

import { viewSettings } from "./view-settings.js";

describe("viewSettings", () => {
	it("lists what the declaration states, in the order GitHub's dialog asks", () => {
		expect(
			viewSettings({
				name: "B",
				filter: "x",
				icon: "alert",
				color: "red",
				visibility: "private",
				description: "Unblock",
			})
		).toBe('icon alert, color red, private, "Unblock"');
	});

	it("is empty for a view that states nothing but a filter", () => {
		expect(viewSettings({ name: "B", filter: "x" })).toBe("");
	});
});
