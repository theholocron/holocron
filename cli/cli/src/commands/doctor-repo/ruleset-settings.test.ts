import { describe, expect, it } from "vitest";

import type { SourceRulesetDetail } from "../../plugin/index.js";
import { compareRulesetSettings } from "./ruleset-settings.js";

const base: SourceRulesetDetail = { name: "r", enforcement: "active", ruleTypes: [], requiredChecks: [] };
const today: SourceRulesetDetail = {
	...base,
	pullRequest: { requireExtraApprovalForUnattributedChanges: false, dismissStaleReviewsOnPush: false },
	strictRequiredStatusChecks: false,
	bypassActors: [{ actorId: 4, actorType: "RepositoryRole", bypassMode: "always" }],
};

describe("compareRulesetSettings", () => {
	it("finds no difference between the defaults and a ruleset written with them", () => {
		expect(compareRulesetSettings(undefined, today)).toEqual([]);
		expect(compareRulesetSettings({}, today)).toEqual([]);
	});

	it("compares nothing the provider did not report", () => {
		expect(compareRulesetSettings({ strictRequiredStatusChecks: true, bypassActors: [] }, base)).toEqual([]);
	});

	it("compares the merge methods against squash only by default (#3348)", () => {
		const live = (allowedMergeMethods: string[]): SourceRulesetDetail => ({
			...today,
			pullRequest: { ...today.pullRequest, allowedMergeMethods },
		});
		expect(compareRulesetSettings(undefined, live(["squash"]))).toEqual([]);
		expect(compareRulesetSettings(undefined, live(["merge", "squash", "rebase"]))).toEqual([
			"ruleset allowed merge methods are merge, rebase, squash, declared squash",
		]);
		expect(compareRulesetSettings(undefined, live([]))).toEqual([
			"ruleset allowed merge methods are none, declared squash",
		]);
		expect(compareRulesetSettings({ mergeMethods: ["rebase", "squash"] }, live(["squash", "rebase"]))).toEqual([]);
		expect(compareRulesetSettings({ mergeMethods: ["squash", "merge"] }, live(["squash"]))).toEqual([
			"ruleset allowed merge methods are squash, declared merge, squash",
		]);
	});

	it("reports a live bypass actor when none are declared", () => {
		expect(compareRulesetSettings({ bypassActors: [] }, today)).toEqual([
			"ruleset bypass actors are RepositoryRole:4/always, declared none",
		]);
	});

	it("names each differing setting", () => {
		const live: SourceRulesetDetail = {
			...today,
			pullRequest: { requireExtraApprovalForUnattributedChanges: true, dismissStaleReviewsOnPush: true },
			strictRequiredStatusChecks: true,
			bypassActors: [],
		};
		const problems = compareRulesetSettings(undefined, live);
		expect(problems).toHaveLength(4);
		expect(problems.join("\n")).toMatch(/requireExtraApprovalForUnattributedChanges is true, declared false/);
		expect(problems.join("\n")).toMatch(/dismissStaleReviewsOnPush is true, declared false/);
		expect(problems.join("\n")).toMatch(/strictRequiredStatusChecks is true, declared false/);
		expect(problems.join("\n")).toMatch(/bypass actors are none, declared RepositoryRole:4\/always/);
	});

	it("accepts a ruleset that matches what the repo declares", () => {
		const live: SourceRulesetDetail = {
			...today,
			pullRequest: {
				requireExtraApprovalForUnattributedChanges: true,
				dismissStaleReviewsOnPush: true,
				dismissalRestriction: { enabled: false, allowedActors: [] },
			},
			strictRequiredStatusChecks: true,
			bypassActors: [{ actorType: "OrganizationAdmin", bypassMode: "always" }],
		};
		expect(
			compareRulesetSettings(
				{
					requireExtraApprovalForUnattributedChanges: true,
					dismissStaleReviewsOnPush: true,
					dismissalRestriction: { enabled: false, allowedActors: [] },
					strictRequiredStatusChecks: true,
					bypassActors: [{ actorType: "OrganizationAdmin", bypassMode: "always" }],
				},
				live
			)
		).toEqual([]);
	});

	it("reports a dismissal restriction that is live and undeclared, or declared and different", () => {
		const live: SourceRulesetDetail = {
			...today,
			pullRequest: { dismissalRestriction: { enabled: false, allowedActors: [] } },
		};
		expect(compareRulesetSettings(undefined, live)[0]).toMatch(
			/dismissalRestriction is enabled=false.*does not declare/
		);
		expect(
			compareRulesetSettings(
				{ dismissalRestriction: { enabled: true, allowedActors: [{ actorId: 1, actorType: "Team" }] } },
				live
			)[0]
		).toMatch(/dismissalRestriction is enabled=false, actors none, declared enabled=true, actors Team:1/);
		expect(
			compareRulesetSettings({ dismissalRestriction: { enabled: false, allowedActors: [] } }, today)[0]
		).toMatch(/is none, declared enabled=false/);
	});
});
