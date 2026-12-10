import { describe, expect, it } from "vitest";

import type { LoadedConfig } from "../../../config/index.js";
import { cutoverTarget } from "./cutover-targets.js";

const loaded = (circleci?: object): LoadedConfig =>
	({ resolved: { ci: circleci === undefined ? undefined : { circleci } } }) as unknown as LoadedConfig;

describe("cutoverTarget", () => {
	it("needs ci.circleci for circleci and says how to opt in", () => {
		expect(cutoverTarget("circleci", loaded())).toEqual({
			problem: expect.stringContaining("ci: { circleci: {} }"),
		});
	});

	it("starts circleci with the cutover parameter, gated in fallback mode", () => {
		expect(cutoverTarget("circleci", loaded({}))).toEqual({
			detail: expect.stringContaining("mode fallback"),
			parameters: { holocron_cutover: true },
		});
	});

	it("says when another circleci mode is not gated", () => {
		expect(cutoverTarget("circleci", loaded({ mode: "primary" }))).toMatchObject({
			detail: expect.stringMatching(/mode primary.*not gated/),
		});
	});

	it("says a side-by-side cutover ignores the shadow switch and posts the checks", () => {
		expect(cutoverTarget("circleci", loaded({ mode: "side-by-side", report: false }))).toMatchObject({
			detail: expect.stringMatching(/mode side-by-side.*ignores the shadow switch and posts the required checks/),
			parameters: { holocron_cutover: true },
		});
	});

	it("asks nothing of a provider with no rules, and is not fooled by an inherited name", () => {
		for (const provider of ["buildkite", "constructor"]) {
			expect(cutoverTarget(provider, loaded())).toEqual({
				detail: `${provider} needs no settings in holocron.config.ts`,
				parameters: {},
			});
		}
	});
});
