import { describe, expect, it } from "vitest";

import { previewInstance } from "./preview-instance.js";

describe("previewInstance", () => {
	it("reads the project and domain an app declares", () => {
		expect(
			previewInstance("sentinel", {
				instances: { preview: { project: "sentinel-preview", domain: "p.example" } },
			})
		).toEqual({ project: "sentinel-preview", domain: "p.example" });
	});

	it("leaves the domain out when none is named", () => {
		expect(previewInstance("sentinel", { instances: { preview: { project: "p" } } })).toEqual({ project: "p" });
	});

	it.each([{}, { instances: {} }, { instances: null }, { instances: "x" }])("is undefined for %j", (options) => {
		expect(previewInstance("sentinel", options)).toBeUndefined();
	});

	it.each([null, "x", 3, {}, { project: "" }, { project: 4 }])("refuses a preview instance of %j", (value) => {
		expect(() => previewInstance("sentinel", { instances: { preview: value } })).toThrow(/instances\.preview/);
	});
});
