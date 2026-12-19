import { describe, expect, it } from "vitest";

import type { ReleaseCommit, ReleaseLineSpec } from "../check-release.type.js";
import { planLine } from "./plan-line.js";

const group: ReleaseLineSpec = { id: "clients", tagPrefix: "clients-v", group: "clients", packages: ["@x/c"] };
const repo: ReleaseLineSpec = { id: "repo", tagPrefix: "v", packages: ["@x/cli"] };
const GROUPS = ["clients", "utils"];

const commit = (subject: string, files: string[], body = ""): ReleaseCommit => ({
	hash: `h-${subject}`,
	subject,
	body,
	files,
});

const plan = (spec: ReleaseLineSpec, commits: ReleaseCommit[], tags: { name: string }[] = [], channel = "latest") => {
	const asked: (string | undefined)[] = [];
	const result = planLine({
		spec,
		groups: GROUPS,
		tags,
		channel,
		commitsSince: (last) => {
			asked.push(last);
			return commits;
		},
	});
	return { result, asked };
};

describe("planLine", () => {
	it("starts a line with no tag at 1.0.0 and reads the whole history", () => {
		const { result, asked } = plan(group, [commit("feat: a", ["clients/x/a.ts"])]);
		expect(asked).toEqual([undefined]);
		expect(result.lastTag).toBeUndefined();
		expect(result.nextVersion).toBe("1.0.0");
		expect(result.bump).toBe("minor");
	});

	it("reads the commits since the newest stable tag of the line", () => {
		const { result, asked } = plan(
			group,
			[commit("fix: a", ["clients/x/a.ts"])],
			[
				{ name: "clients-v2.3.0" },
				{ name: "clients-v2.12.1" },
				{ name: "clients-v2.9.0" },
				{ name: "clients-v3.0.0-alpha.1" },
				{ name: "utils-v9.0.0" },
				{ name: "clients-vnext" },
			]
		);
		expect(asked).toEqual(["clients-v2.12.1"]);
		expect(result.lastTag?.version).toBe("2.12.1");
		expect(result.nextVersion).toBe("2.12.2");
	});

	it("takes the biggest bump among the counting commits", () => {
		const files = ["clients/x/a.ts"];
		const tags = [{ name: "clients-v1.2.3" }];
		expect(plan(group, [commit("fix: a", files), commit("feat: b", files)], tags).result).toMatchObject({
			bump: "minor",
			nextVersion: "1.3.0",
		});
		expect(plan(group, [commit("feat: b", files), commit("fix: a", files)], tags).result.bump).toBe("minor");
		expect(plan(group, [commit("fix: a", files), commit("fix!: b", files)], tags).result).toMatchObject({
			bump: "major",
			nextVersion: "2.0.0",
		});
	});

	it("counts a group's commits by its folder, not another group's or the repo's", () => {
		const { result } = plan(
			group,
			[
				commit("feat: here", ["clients/x/a.ts"]),
				commit("feat: elsewhere", ["utils/y.ts"]),
				commit("feat: repo", ["cli/z.ts"]),
				commit("feat: mixed", ["utils/y.ts", "clients/x/b.ts"]),
				commit("chore: not a release", ["clients/x/c.ts"]),
			],
			[{ name: "clients-v1.0.0" }]
		);
		expect(result.counting.map((c) => c.subject)).toEqual(["feat: here", "feat: mixed"]);
	});

	it("counts the repo-wide line's commits when any file sits outside every group", () => {
		const { result } = plan(
			repo,
			[
				commit("feat: group only", ["clients/x/a.ts", "utils/b.ts"]),
				commit("fix: outside", ["cli/z.ts"]),
				commit("fix: beside", ["clients/x/a.ts", "plugins/p.ts"]),
				commit("feat: not a folder of a group", ["clients-old/a.ts"]),
			],
			[{ name: "v6.0.0" }]
		);
		expect(result.counting.map((c) => c.subject)).toEqual([
			"fix: outside",
			"fix: beside",
			"feat: not a folder of a group",
		]);
		expect(result.nextVersion).toBe("6.1.0");
	});

	it("counts nothing, and names no version, when no commit releases", () => {
		const { result } = plan(group, [commit("docs: a", ["clients/x/a.md"])], [{ name: "clients-v1.0.0" }]);
		expect(result).toEqual({ lastTag: { name: "clients-v1.0.0", version: "1.0.0" }, counting: [] });
	});

	it("reads a prerelease channel's newest tag and leaves the next version to semantic-release", () => {
		const { result, asked } = plan(
			repo,
			[commit("feat: a", ["cli/a.ts"])],
			[{ name: "v5.0.0-alpha.9" }, { name: "v5.0.0-alpha.10" }, { name: "v4.0.0" }],
			"alpha"
		);
		expect(asked).toEqual(["v5.0.0-alpha.10"]);
		expect(result.nextVersion).toBeUndefined();
		expect(result.bump).toBe("minor");
	});

	it("raises a patch from the tag's version", () => {
		const { result } = plan(group, [commit("fix: a", ["clients/a.ts"])], [{ name: "clients-v1.0.0" }]);
		expect(result.nextVersion).toBe("1.0.1");
	});
});
