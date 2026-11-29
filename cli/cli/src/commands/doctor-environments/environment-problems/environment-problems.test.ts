import { describe, expect, it } from "vitest";

import { environmentProblems } from "./environment-problems.js";

const gate = {
	name: "sentinel-production",
	reviewers: [{ type: "User" as const, id: 1 }],
	waitTimer: 5,
	preventSelfReview: false,
};

describe("environmentProblems", () => {
	it("is empty when every declared setting holds, whatever the case of the name", () => {
		expect(
			environmentProblems(
				[gate],
				[
					{
						name: "Sentinel-Production",
						reviewers: [{ type: "User", id: 1 }],
						waitTimer: 5,
						preventSelfReview: false,
					},
				]
			)
		).toEqual([]);
	});

	it("leaves a missing Environment to the existence check", () => {
		expect(environmentProblems([gate], [])).toEqual([]);
	});

	it("names a reviewer that is missing, and one that is not declared", () => {
		expect(environmentProblems([gate], [{ name: "sentinel-production", reviewers: [], waitTimer: 5 }])).toEqual([
			"sentinel-production: required reviewers lack User:1",
		]);
		expect(
			environmentProblems(
				[{ name: "a", reviewers: [{ type: "User", id: 1 }] }],
				[
					{
						name: "a",
						reviewers: [
							{ type: "User", id: 1 },
							{ type: "Team", id: 9 },
						],
					},
				]
			)
		).toEqual(["a: required reviewers have Team:9, which the config does not declare"]);
	});

	it("treats an Environment with no reviewers listed as having none", () => {
		expect(environmentProblems([{ name: "a", reviewers: [{ type: "Team", id: 2 }] }], [{ name: "a" }])).toEqual([
			"a: required reviewers lack Team:2",
		]);
	});

	it("compares the wait timer and the self-review rule, a missing value counting as 0 and false", () => {
		expect(environmentProblems([{ name: "a", waitTimer: 10, preventSelfReview: true }], [{ name: "a" }])).toEqual([
			"a: wait timer is 0 minutes, the config says 10",
			"a: prevent self-review is false, the config says true",
		]);
	});

	it("compares only what the declaration writes", () => {
		expect(
			environmentProblems(
				[{ name: "a" }],
				[{ name: "a", reviewers: [{ type: "User", id: 1 }], waitTimer: 30, preventSelfReview: true }]
			)
		).toEqual([]);
	});
});
