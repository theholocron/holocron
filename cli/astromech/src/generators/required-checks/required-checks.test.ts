import { describe, expect, it } from "vitest";

import { AGGREGATE_CHECK_NAME } from "../../aggregate/post-aggregate/post-aggregate.type.js";
import { AGGREGATE_CHECK, DCO_CHECK, requiredChecks } from "./required-checks.js";

describe("requiredChecks", () => {
	it("names the aggregate check by its caller and called job", () => {
		expect(AGGREGATE_CHECK).toBe("ci / Required checks");
		expect(AGGREGATE_CHECK).toBe(AGGREGATE_CHECK_NAME);
	});

	it("names Sentinel's DCO check, which replaced the DCO app's `DCO` (#1044)", () => {
		expect(DCO_CHECK).toBe("validate:dco / Run Developer Certificate of Origin");
	});

	it("is `ci / Required checks` and the DCO check with the aggregate, whatever the manifest holds", () => {
		expect(requiredChecks({}, true)).toEqual(["ci / Required checks", DCO_CHECK]);
		expect(
			requiredChecks(
				{
					tasks: [{ name: "typecheck", required: true }],
					extraRequiredChecks: ["codecov/patch", "Generated files / Check"],
				},
				true
			)
		).toEqual(["ci / Required checks", DCO_CHECK]);
	});

	it("is `DCO` then the per-task contexts then the extras without the aggregate", () => {
		expect(
			requiredChecks(
				{
					tasks: [{ name: "typecheck", required: true }],
					extraRequiredChecks: ["codecov/patch"],
				},
				false
			)
		).toEqual([DCO_CHECK, "typecheck / Run tsc --noEmit", "codecov/patch"]);
	});

	it("requires a Sentinel-run `lint:editorconfig` under the name Sentinel posts (#3145)", () => {
		expect(
			requiredChecks({ tasks: [{ name: "lint:editorconfig", required: true, sentinel: true }] }, false)
		).toEqual([DCO_CHECK, "lint:editorconfig / Run editorconfig"]);
	});

	it("adds the required statuses a coverage provider reports, after the extras, and not the others", () => {
		const statusContexts = [
			{ name: "cov/patch", required: true },
			{ name: "cov/patch/a", required: false },
		];
		expect(requiredChecks({ extraRequiredChecks: ["X", "cov/patch"] }, false, statusContexts)).toEqual([
			DCO_CHECK,
			"X",
			"cov/patch",
		]);
		expect(requiredChecks({}, false, statusContexts)).toEqual([DCO_CHECK, "cov/patch"]);
		expect(requiredChecks({}, true, statusContexts)).toEqual(["ci / Required checks", DCO_CHECK]);
	});

	it("lists `DCO` once when an extra repeats it", () => {
		expect(requiredChecks({ extraRequiredChecks: [DCO_CHECK, "X"] }, false)).toEqual([DCO_CHECK, "X"]);
	});

	it("leaves the DCO check out with `ci.dco: false`, with and without the aggregate (#3315)", () => {
		const config = {
			ci: { dco: false },
			tasks: [{ name: "typecheck", required: true }],
			extraRequiredChecks: ["codecov/patch"],
		};
		expect(requiredChecks(config, true)).toEqual(["ci / Required checks"]);
		expect(requiredChecks(config, false)).toEqual(["typecheck / Run tsc --noEmit", "codecov/patch"]);
	});

	it("keeps the DCO check with `ci.dco: true` or with no `dco` key", () => {
		expect(requiredChecks({ ci: { dco: true } }, true)).toEqual(["ci / Required checks", DCO_CHECK]);
		expect(requiredChecks({ ci: { aggregate: "none" } }, false)).toEqual([DCO_CHECK]);
	});
});
