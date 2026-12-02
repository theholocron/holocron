import { describe, expect, it } from "vitest";

import { isInfoRun } from "./is-info-run.js";

describe("isInfoRun", () => {
	it("is true for help and version in either spelling", () => {
		for (const flag of ["--help", "-h", "--version", "-v"]) expect(isInfoRun(["sync", flag])).toBe(true);
	});

	it("is false for anything else", () => {
		expect(isInfoRun(["sync", "specs", "--dry-run"])).toBe(false);
		expect(isInfoRun([])).toBe(false);
	});
});
