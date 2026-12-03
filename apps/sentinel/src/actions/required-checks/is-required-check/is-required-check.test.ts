import { describe, expect, it } from "vitest";

import { isRequiredCheck } from "./is-required-check.js";

const REQUIRED = { expected: ["typecheck", "validate:dco"], statuses: ["codecov/patch"] };

describe("isRequiredCheck", () => {
	it("matches a run named `<id> / ...` for an expected id", () => {
		expect(isRequiredCheck("typecheck / Conclusion", REQUIRED)).toBe(true);
		expect(isRequiredCheck("validate:dco / Run Developer Certificate of Origin", REQUIRED)).toBe(true);
	});

	it("matches a run named like a status context", () => {
		expect(isRequiredCheck("codecov/patch", REQUIRED)).toBe(true);
	});

	it("is false for any other name, a bare id and a longer id that only starts alike", () => {
		expect(isRequiredCheck("lint:code / Conclusion", REQUIRED)).toBe(false);
		expect(isRequiredCheck("typecheck", REQUIRED)).toBe(false);
		expect(isRequiredCheck("typecheck:strict / Conclusion", REQUIRED)).toBe(false);
	});
});
