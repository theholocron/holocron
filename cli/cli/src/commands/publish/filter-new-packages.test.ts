import { describe, expect, it } from "vitest";

import { filterNewPackages } from "./filter-new-packages.js";
import type { PublicPackageEntry } from "./public-package-entry.type.js";
import type { PublishExecResult } from "./publish.type.js";

const entry = (name: string): PublicPackageEntry => ({ name, version: "1.0.0", dir: `./packages/${name}` });

/** `npm view <name> version` answers from a name to version map; a name not in it is a 404. */
function execFor(versions: Record<string, string>) {
	return async (_cmd: string, args: string[]): Promise<PublishExecResult> => {
		const version = versions[args[1] ?? ""];
		return version === undefined
			? { exitCode: 1, stdout: "", stderr: "E404" }
			: { exitCode: 0, stdout: `${version}\n`, stderr: "" };
	};
}

describe("filterNewPackages", () => {
	it("keeps a package npm does not know and skips one that has a real version", async () => {
		const lines: string[] = [];
		const kept = await filterNewPackages(
			[entry("new"), entry("old")],
			"/tmp",
			execFor({ old: "2.3.4" }),
			(l) => lines.push(l),
			5,
			20
		);
		expect(kept.map((e) => e.name)).toEqual(["new"]);
		expect(lines.join("\n")).toContain("already published (v2.3.4)");
	});

	it("keeps a package whose only version is npm's 0.0.0-stage placeholder, so a rerun reaches its pending stage", async () => {
		const lines: string[] = [];
		const kept = await filterNewPackages(
			[entry("staged")],
			"/tmp",
			execFor({ staged: "0.0.0-stage" }),
			(l) => lines.push(l),
			6,
			20
		);
		expect(kept.map((e) => e.name)).toEqual(["staged"]);
		expect(lines).toEqual([]);
	});
});
