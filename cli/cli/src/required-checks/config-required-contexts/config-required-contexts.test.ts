import { describe, expect, it } from "vitest";

import { configRequiredContexts } from "./config-required-contexts.js";

const DCO = "validate:dco / Run Developer Certificate of Origin";

describe("configRequiredContexts", () => {
	it("is the repo's own list, whole and de-duplicated, when it declares one", () => {
		expect(
			configRequiredContexts({ tasks: [], repo: { requiredChecks: ["a / b", "a / b", "codecov/patch"] } })
		).toEqual(["a / b", "codecov/patch"]);
	});

	it("is the DCO check, the required tasks and the extra checks when it declares none", () => {
		const contexts = configRequiredContexts({
			tasks: [{ name: "typecheck", required: true }],
			extraRequiredChecks: ["codecov/patch"],
			ci: { aggregate: "none" },
		} as never);
		expect(contexts[0]).toBe(DCO);
		expect(contexts).toContain("codecov/patch");
		expect(contexts).toHaveLength(3);
	});

	it("is the DCO check alone for a config with nothing else", () => {
		expect(configRequiredContexts({ tasks: [] })).toEqual([DCO]);
	});
});
