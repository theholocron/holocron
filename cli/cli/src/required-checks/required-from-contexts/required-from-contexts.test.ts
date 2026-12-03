import { describe, expect, it } from "vitest";

import { requiredFromContexts } from "./required-from-contexts.js";

describe("requiredFromContexts", () => {
	it("reads a context with ` / ` as a check id and one without as a status", () => {
		expect(
			requiredFromContexts([
				"validate:dco / Run Developer Certificate of Origin",
				"test:unit / Conclusion",
				"codecov/patch",
				"codecov/patch/documentation",
			])
		).toEqual({
			expected: ["validate:dco", "test:unit"],
			statuses: ["codecov/patch", "codecov/patch/documentation"],
		});
	});

	it("keeps the part before the first separator and drops duplicates", () => {
		expect(requiredFromContexts(["a / b / c", "a / d", "codecov/project", "codecov/project"])).toEqual({
			expected: ["a"],
			statuses: ["codecov/project"],
		});
	});

	it("is empty for no contexts", () => {
		expect(requiredFromContexts([])).toEqual({ expected: [], statuses: [] });
	});
});
