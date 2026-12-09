import { circleciConfig } from "@theholocron/astromech";

import { readPnpmVersion } from "./read-pnpm-version.js";
import type { GeneratedRepoFile, RepoFilesInput } from "./repo-files.type.js";

/** Where CircleCI reads its config. */
export const CIRCLECI_CONFIG_PATH = ".circleci/config.yml";

/**
 * The CircleCI config of a repo that opts in with `ci.circleci` (spec `tech-circleci-ci-provider`, SPEC-0122): one job
 * per task of the manifest, each running `holocron run <task>`. A repo that does not opt in gets no file, so nothing it
 * generated before changes. `setup`, `sync` and `probe generated check` all take it from here.
 */
export function generateCircleciFiles(input: RepoFilesInput): GeneratedRepoFile[] {
	const pnpmVersion = readPnpmVersion(input.repoRoot);
	const content = circleciConfig(input.loaded.resolved, pnpmVersion === undefined ? {} : { pnpmVersion });
	if (content === undefined) return [];
	const step = `write ${CIRCLECI_CONFIG_PATH}`;
	return [{ kind: "file", path: CIRCLECI_CONFIG_PATH, content, step, syncStep: step }];
}
