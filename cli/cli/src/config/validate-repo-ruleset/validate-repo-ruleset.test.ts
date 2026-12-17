import { describe, expect, it } from "vitest";

import type { RepoRuleset } from "../config/index.js";
import { validateRepoRuleset } from "./validate-repo-ruleset.js";

const bad = (value: unknown) => () => validateRepoRuleset(value as RepoRuleset);

describe("validateRepoRuleset", () => {
	it("accepts nothing, an empty block and every setting", () => {
		expect(() => validateRepoRuleset(undefined)).not.toThrow();
		expect(() => validateRepoRuleset({})).not.toThrow();
		expect(() =>
			validateRepoRuleset({
				requireExtraApprovalForUnattributedChanges: true,
				dismissalRestriction: { enabled: true, allowedActors: [{ actorId: 7, actorType: "Team" }] },
				strictRequiredStatusChecks: true,
				dismissStaleReviewsOnPush: true,
				bypassActors: [
					{ actorId: 4, actorType: "RepositoryRole", bypassMode: "always" },
					{ actorType: "OrganizationAdmin", bypassMode: "pull_request" },
				],
			})
		).not.toThrow();
		expect(() => validateRepoRuleset({ bypassActors: [] })).not.toThrow();
	});

	it("accepts a list of merge methods and refuses a bad one (#3348)", () => {
		expect(() => validateRepoRuleset({ mergeMethods: ["squash"] })).not.toThrow();
		expect(() => validateRepoRuleset({ mergeMethods: ["merge", "squash", "rebase"] })).not.toThrow();
		expect(bad({ mergeMethods: "squash" })).toThrow(/mergeMethods` must be a list of at least one of/);
		expect(bad({ mergeMethods: [] })).toThrow(/mergeMethods` must be a list of at least one of/);
		expect(bad({ mergeMethods: ["squash", "fast-forward"] })).toThrow(/mergeMethods`\[1\] must be one of/);
		expect(bad({ mergeMethods: [1] })).toThrow(/mergeMethods`\[0\] must be one of/);
		expect(bad({ mergeMethods: ["squash", "squash"] })).toThrow(/lists a method twice/);
	});

	it("refuses what is not an object or a known key", () => {
		expect(bad("x")).toThrow(/`repo.ruleset` must be an object/);
		expect(bad({ dismissStale: true })).toThrow(/`repo.ruleset.dismissStale` is not a ruleset setting/);
	});

	it("refuses a non-boolean flag, naming the path", () => {
		expect(bad({ strictRequiredStatusChecks: "yes" })).toThrow(
			/repo.ruleset.strictRequiredStatusChecks` must be true or false/
		);
		expect(bad({ dismissStaleReviewsOnPush: 1 })).toThrow(/dismissStaleReviewsOnPush` must be true or false/);
		expect(bad({ requireExtraApprovalForUnattributedChanges: null })).toThrow(/must be true or false/);
	});

	it("refuses a malformed dismissalRestriction", () => {
		expect(bad({ dismissalRestriction: true })).toThrow(/dismissalRestriction` must be an object/);
		expect(bad({ dismissalRestriction: { allowedActors: [] } })).toThrow(
			/dismissalRestriction`.enabled must be true or false/
		);
		expect(bad({ dismissalRestriction: { enabled: false } })).toThrow(/allowedActors must be a list/);
		expect(bad({ dismissalRestriction: { enabled: false, allowedActors: [1] } })).toThrow(
			/allowedActors\[0\]` must be an object/
		);
		expect(
			bad({ dismissalRestriction: { enabled: false, allowedActors: [{ actorId: "a", actorType: "Team" }] } })
		).toThrow(/allowedActors\[0\]`.actorId must be a whole number/);
		expect(
			bad({ dismissalRestriction: { enabled: false, allowedActors: [{ actorId: 1, actorType: "Bot" }] } })
		).toThrow(/allowedActors\[0\]`.actorType must be one of/);
	});

	it("refuses a malformed bypass actor", () => {
		expect(bad({ bypassActors: {} })).toThrow(/bypassActors` must be a list/);
		expect(bad({ bypassActors: [1] })).toThrow(/bypassActors\[0\]` must be an object/);
		expect(bad({ bypassActors: [{ actorId: 4, actorType: "Role", bypassMode: "always" }] })).toThrow(
			/actorType must be one of/
		);
		expect(bad({ bypassActors: [{ actorId: 4, actorType: "Team", bypassMode: "sometimes" }] })).toThrow(
			/bypassMode must be one of/
		);
		expect(bad({ bypassActors: [{ actorType: "Team", bypassMode: "always" }] })).toThrow(
			/actorId is required for "Team"/
		);
		const twice = { actorId: 4, actorType: "Team", bypassMode: "always" };
		expect(bad({ bypassActors: [twice, twice] })).toThrow(/Team:4 is listed twice/);
	});
});
