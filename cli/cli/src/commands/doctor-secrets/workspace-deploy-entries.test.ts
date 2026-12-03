import { describe, expect, it } from "vitest";

import { resolveConfig } from "../../config/index.js";
import type { WorkspaceConfig } from "../workspace-configs/index.js";
import { workspaceDeployEntries } from "./workspace-deploy-entries.js";

type Raw = Parameters<typeof resolveConfig>[0];

const loaded = (path: string, repo?: Record<string, unknown>): WorkspaceConfig => ({
	path,
	dir: `/r/${path}`,
	resolved: resolveConfig({ name: path, providers: {}, ...(repo ? { repo } : {}) } as unknown as Raw),
});

describe("workspaceDeployEntries", () => {
	it("collects every package's deploy entries and skips a package that could not be read", async () => {
		const result = await workspaceDeployEntries("/r", async () => [
			loaded("apps/a", { secrets: { deploy: [{ environment: "e", prefix: "A_" }] } }),
			loaded("apps/none"),
			loaded("apps/nodeploy", { secrets: {} }),
			{ path: "apps/bad", dir: "/r/apps/bad", error: "boom" },
		]);
		expect(result.entries).toEqual([{ environment: "e", prefix: "A_" }]);
		expect(result.rows).toHaveLength(1);
		expect(result.rows[0]).toMatchObject({ id: "workspace-deploy:apps/bad", status: "skip" });
		expect(result.rows[0]!.detail).toContain("boom");
	});

	it("reads the real workspace by default (none where there is no workspace file)", async () => {
		expect(await workspaceDeployEntries("/nonexistent-root-for-test")).toEqual({ entries: [], rows: [] });
	});
});
