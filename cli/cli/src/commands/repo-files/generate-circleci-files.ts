import { CIRCLECI_CONTINUATION_PATH, circleciConfig } from "@theholocron/astromech";

import { readPnpmVersion } from "./read-pnpm-version.js";
import type { GeneratedRepoFile, RepoFilesInput } from "./repo-files.type.js";

/** Where CircleCI reads its config. */
export const CIRCLECI_CONFIG_PATH = ".circleci/config.yml";

/**
 * The CircleCI files of a repo that opts in with `ci.circleci` (spec `tech-circleci-ci-provider`, SPEC-0122): one job
 * per task of the manifest, each running `holocron run <task>`. `side-by-side` has a second file, which the first one's
 * setup job continues the pipeline with. A repo that does not opt in gets no file, so nothing it generated before
 * changes. `setup`, `sync` and `probe generated check` all take them from here.
 */
export function generateCircleciFiles(input: RepoFilesInput): GeneratedRepoFile[] {
	const pnpmVersion = readPnpmVersion(input.repoRoot);
	const files = circleciConfig(input.loaded.resolved, pnpmVersion === undefined ? {} : { pnpmVersion });
	if (files === undefined) return [];
	const file = (path: string, content: string): GeneratedRepoFile => {
		const step = `write ${path}`;
		return { kind: "file", path, content, step, syncStep: step };
	};
	return [
		file(CIRCLECI_CONFIG_PATH, files.config),
		...(files.continuation === undefined ? [] : [file(CIRCLECI_CONTINUATION_PATH, files.continuation)]),
	];
}
