import { describe, expect, it } from "vitest";

import { readAutoFix } from "./read-auto-fix.js";

describe("readAutoFix", () => {
	it("reads the flat id `format`", () => {
		expect(readAutoFix([{ name: "format", with: { autoFix: false } }])).toBe(false);
		expect(readAutoFix([{ name: "format", with: { autoFix: true } }])).toBe(true);
	});

	it("takes the first `format` entry that declares a boolean", () => {
		const entries = [
			{ name: "format" },
			{ name: "format", with: { autoFix: false } },
			{ name: "format", with: { autoFix: true } },
		];
		expect(readAutoFix(entries)).toBe(false);
	});

	it("is undefined when no `format` entry is present or the entries carry no autoFix", () => {
		expect(readAutoFix([])).toBeUndefined();
		expect(readAutoFix([{ name: "typecheck", with: { autoFix: false } }])).toBeUndefined();
		expect(readAutoFix([{ name: "format" }, { name: "format", with: {} }])).toBeUndefined();
	});

	it("does not read the old alias `sourceQuality.formatting`, which is no task any more", () => {
		expect(readAutoFix([{ name: "sourceQuality.formatting", with: { autoFix: false } }])).toBeUndefined();
	});

	it("ignores a value that is not a boolean", () => {
		expect(readAutoFix([{ name: "format", with: { autoFix: "false" } }])).toBeUndefined();
		expect(readAutoFix([{ name: "format", with: { autoFix: 0 } }])).toBeUndefined();
	});
});
