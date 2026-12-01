import { readWorkspaceConfigs, type WorkspaceConfig } from "../workspace-configs/index.js";
import type { WorkspaceDeploy } from "./doctor-secrets.type.js";

/**
 * The `repo.secrets.deploy` entries of every workspace package, which feed names the root config does not list (Sentinel's
 * and Comlink's lists for `prod` and `preview`). A package whose config cannot be read is one skipped row naming it, never
 * a failure. Names only; nothing is written.
 *
 * @param repoRoot - The repository root.
 * @param read - Reads the packages' configs. Defaults to `readWorkspaceConfigs()`; tests pass a fake.
 */
export async function workspaceDeployEntries(
	repoRoot: string,
	read: (repoRoot: string) => Promise<WorkspaceConfig[]> = readWorkspaceConfigs
): Promise<WorkspaceDeploy> {
	const result: WorkspaceDeploy = { entries: [], rows: [] };
	for (const pkg of await read(repoRoot)) {
		if ("error" in pkg) {
			result.rows.push({
				id: `workspace-deploy:${pkg.path}`,
				title: `${pkg.path} deploy list`,
				status: "skip",
				detail: `could not read its config, so the names its repo.secrets.deploy feeds are not counted: ${pkg.error}`,
				problems: [],
			});
		} else {
			result.entries.push(...(pkg.resolved.repo?.secrets?.deploy ?? []));
		}
	}
	return result;
}
