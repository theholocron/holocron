import { afterEach, describe, expect, it, vi } from "vitest";

const realCheckReleaseIo = vi.hoisted(() => vi.fn());
vi.mock("../real-check-release-io/index.js", () => ({ realCheckReleaseIo }));

import { loadedWith } from "../../migrate/migrate.testing.js";
import { runCheckRelease } from "./run-check-release.js";

afterEach(() => vi.restoreAllMocks());

describe("runCheckRelease defaults", () => {
	it("reads the real io for the repo, prints to the console and uses the main branch", async () => {
		realCheckReleaseIo.mockReturnValue({
			tags: () => [],
			packages: () => ["@x/cli"],
			distTags: async () => undefined,
			now: () => 0,
			commits: () => [],
			resolveBranch: (branch: string) => `tip-${branch}`,
			fetchTags: () => {},
			sleep: async () => {},
		});
		const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
		const report = await runCheckRelease({ loaded: loadedWith({}), context: { repoRoot: "/repo" } });
		expect(realCheckReleaseIo).toHaveBeenCalledWith("/repo");
		expect(log).toHaveBeenCalled();
		expect(report.branch).toBe("main");
	});
});
