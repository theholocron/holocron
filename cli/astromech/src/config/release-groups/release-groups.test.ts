import { describe, expect, it } from "vitest";

import { releaseGroups } from "./release-groups.js";

const publish = (withInputs: Record<string, unknown>) => ({ tasks: [{ name: "release", with: withInputs }] });

describe("releaseGroups", () => {
	it("lists the folder names, whether a group is written as a name or as an object", () => {
		expect(
			releaseGroups(publish({ groups: ["utils", { name: "cli", "sentry-project": "x" }, "observability"] }))
		).toEqual(["utils", "cli", "observability"]);
	});

	it("is empty for a repo that releases as one", () => {
		expect(releaseGroups(publish({ "sentry-project": "x" }))).toEqual([]);
		expect(releaseGroups({ tasks: [{ name: "release" }] })).toEqual([]);
		expect(releaseGroups({ tasks: ["release"] })).toEqual([]);
		expect(releaseGroups({ tasks: ["test:unit"] })).toEqual([]);
		expect(releaseGroups({})).toEqual([]);
	});

	it("ignores `groups` on another task", () => {
		expect(releaseGroups({ tasks: [{ name: "test:unit", with: { groups: ["a"] } }] })).toEqual([]);
	});

	it("reads the groups of a task spelled `release` as well as the old `release`", () => {
		expect(releaseGroups({ tasks: [{ name: "release", with: { groups: ["utils"] } }] })).toEqual(["utils"]);
	});

	it("skips entries it cannot read a name from, and a `groups` that is not a list", () => {
		expect(releaseGroups(publish({ groups: ["a", 3, null, {}, { name: 4 }, { name: "b" }] }))).toEqual(["a", "b"]);
		expect(releaseGroups(publish({ groups: "utils" }))).toEqual([]);
	});
});
