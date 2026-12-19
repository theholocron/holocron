import { describe, expect, it } from "vitest";

import { releaseLineSpecs } from "./release-line-specs.js";

const tasks = [{ name: "release", with: { groups: ["clients", "ci"] } }] as never;
const packages = (scope: { group?: string; excludeGroups?: readonly string[] }) =>
	scope.group === "clients" ? ["@x/c"] : scope.group === "ci" ? [] : ["@x/cli"];

describe("releaseLineSpecs", () => {
	it("lists the groups in order, keeping one that publishes nothing, then the repo-wide line", () => {
		expect(releaseLineSpecs({ tasks }, { packages })).toEqual([
			{ id: "clients", tagPrefix: "clients-v", group: "clients", packages: ["@x/c"] },
			{ id: "ci", tagPrefix: "ci-v", group: "ci", packages: [] },
			{ id: "repo", tagPrefix: "v", packages: ["@x/cli"] },
		]);
	});

	it("leaves the repo-wide line out when every public package is in a group", () => {
		const grouped = (scope: { group?: string; excludeGroups?: readonly string[] }) =>
			scope.group === "clients" ? ["@x/c"] : [];
		expect(releaseLineSpecs({ tasks }, { packages: grouped }).map((spec) => spec.id)).toEqual(["clients", "ci"]);
	});

	it("is the repo-wide line alone with no groups", () => {
		expect(releaseLineSpecs({ tasks: [] }, { packages })).toEqual([
			{ id: "repo", tagPrefix: "v", packages: ["@x/cli"] },
		]);
	});
});
