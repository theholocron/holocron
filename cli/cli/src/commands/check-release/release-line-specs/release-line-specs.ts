import { releaseGroups, type TasksConfig } from "@theholocron/astromech/config";

import type { ReleaseLineSpec } from "../check-release.type.js";
import type { CheckReleaseIo } from "../check-release.type.js";

/**
 * The lines a repo releases on, in the order the release workflow runs them: one per version group of the `release`
 * task (tags `<group>-v<version>`), then the repo-wide one (tags `v<version>`) when any public package sits outside the
 * groups. Unlike `doctor releases`, a group that publishes nothing to npm (`ci`, `templates`) is kept: it still
 * tags a release.
 */
export function releaseLineSpecs(
	config: Pick<TasksConfig, "tasks">,
	io: Pick<CheckReleaseIo, "packages">
): ReleaseLineSpec[] {
	const groups = releaseGroups(config);
	const repoPackages = io.packages({ excludeGroups: groups });
	return [
		...groups.map((group) => ({ id: group, tagPrefix: `${group}-v`, group, packages: io.packages({ group }) })),
		...(repoPackages.length > 0 ? [{ id: "repo", tagPrefix: "v", packages: repoPackages }] : []),
	];
}
