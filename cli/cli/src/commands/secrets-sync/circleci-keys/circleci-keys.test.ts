import { describe, expect, it } from "vitest";

import { circleciKeys } from "./circleci-keys.js";

describe("circleciKeys", () => {
	it("gives the listed keys of the environment's circleci entries, once each", () => {
		expect(
			circleciKeys(
				[
					{ environment: "ci", scope: "circleci", keys: ["A", "B"] },
					{ environment: "ci", scope: "circleci", keys: ["B", "C"] },
					{ environment: "prod", scope: "circleci", keys: ["D"] },
					{ environment: "ci", keys: ["E"] },
				],
				"ci"
			)
		).toEqual(["A", "B", "C"]);
	});

	it("is empty with no entries, and never reads a missing list as every key", () => {
		expect(circleciKeys(undefined, "ci")).toEqual([]);
		expect(circleciKeys([{ environment: "ci", scope: "circleci" }], "ci")).toEqual([]);
	});
});
