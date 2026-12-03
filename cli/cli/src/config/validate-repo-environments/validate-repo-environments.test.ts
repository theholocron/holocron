import { describe, expect, it } from "vitest";

import type { RepoEnvironment } from "../config/index.js";
import { MAX_REVIEWERS, validateRepoEnvironments } from "./validate-repo-environments.js";

const ok: RepoEnvironment = {
	name: "sentinel-production",
	reviewers: [{ type: "User", id: 5769156 }],
	waitTimer: 5,
	preventSelfReview: false,
};
const bad = (value: unknown) => () => validateRepoEnvironments(value as RepoEnvironment[]);

describe("validateRepoEnvironments", () => {
	it("accepts nothing, an empty list and a full entry", () => {
		expect(() => validateRepoEnvironments(undefined)).not.toThrow();
		expect(() => validateRepoEnvironments([])).not.toThrow();
		expect(() => validateRepoEnvironments([ok, { name: "bare" }])).not.toThrow();
	});

	it("refuses what is not a list of objects", () => {
		expect(bad({})).toThrow(/must be a list/);
		expect(bad([null])).toThrow(/repo\.environments\[0\]` must be an object/);
		expect(bad([[]])).toThrow(/must be an object/);
	});

	it("refuses a key it does not know, a missing name and a name given twice whatever the case", () => {
		expect(bad([{ name: "a", branches: [] }])).toThrow(/has no `branches`/);
		expect(bad([{}])).toThrow(/needs a `name`/);
		expect(bad([{ name: " " }])).toThrow(/needs a `name`/);
		expect(bad([{ name: "Prod" }, { name: "prod" }])).toThrow(/declared twice/);
	});

	it.each([-1, 1.5, 43_201, "5"])("refuses a wait timer of %j", (waitTimer) => {
		expect(bad([{ name: "a", waitTimer }])).toThrow(/`waitTimer` is a whole number of minutes/);
	});

	it("accepts the wait timer's limits", () => {
		expect(() =>
			validateRepoEnvironments([
				{ name: "a", waitTimer: 0 },
				{ name: "b", waitTimer: 43_200 },
			])
		).not.toThrow();
	});

	it("refuses a preventSelfReview that is not a boolean", () => {
		expect(bad([{ name: "a", preventSelfReview: "yes" }])).toThrow(/true or false/);
	});

	it("refuses reviewers that are not a list, are too many, or are not objects", () => {
		expect(bad([{ name: "a", reviewers: "me" }])).toThrow(/`reviewers` must be a list/);
		const many = Array.from({ length: MAX_REVIEWERS + 1 }, (_, i) => ({ type: "User", id: i + 1 }));
		expect(bad([{ name: "a", reviewers: many }])).toThrow(/at most 6 reviewers/);
		expect(bad([{ name: "a", reviewers: [null] }])).toThrow(/a reviewer must be an object/);
	});

	it("refuses a reviewer given as a login, with another key, another type or an id that is not a positive whole number", () => {
		expect(bad([{ name: "a", reviewers: [{ type: "User", login: "me" }] }])).toThrow(/a numeric `id`, not a login/);
		expect(bad([{ name: "a", reviewers: [{ type: "Bot", id: 1 }] }])).toThrow(/"User" or "Team"/);
		expect(bad([{ name: "a", reviewers: [{ type: "User", id: 0 }] }])).toThrow(/positive whole number/);
		expect(bad([{ name: "a", reviewers: [{ type: "Team", id: "7" }] }])).toThrow(/positive whole number/);
	});

	it("refuses the same reviewer twice, and allows a user and a team that share an id", () => {
		expect(
			bad([
				{
					name: "a",
					reviewers: [
						{ type: "User", id: 1 },
						{ type: "User", id: 1 },
					],
				},
			])
		).toThrow(/User:1 is listed twice/);
		expect(() =>
			validateRepoEnvironments([
				{
					name: "a",
					reviewers: [
						{ type: "User", id: 1 },
						{ type: "Team", id: 1 },
					],
				},
			])
		).not.toThrow();
	});
});
