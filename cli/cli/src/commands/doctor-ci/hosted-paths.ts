import type { CiWorkflowFile } from "./doctor-ci.type.js";
import { CI_TAG, HOLOCRON_REPO } from "./remote-constants.js";

/** A file or action in holocron that a workflow names at the tag. */
export interface HostedPath {
	/** The path inside the repository, a workflow file or an action's folder. */
	path: string;
	/** The workflow files that name it. */
	files: string[];
}

const USES = new RegExp(`^\\s*(?:-\\s+)?uses:\\s*["']?${HOLOCRON_REPO}/([^@\\s"']+)@${CI_TAG}["']?\\s*(?:#.*)?$`, "gm");

/**
 * Every `theholocron/holocron/<path>@ci-v1` a workflow calls, in a job (`uses:` of a reusable workflow) or a step (an
 * action), once each, with the files that name it.
 */
export function hostedPaths(workflows: readonly CiWorkflowFile[]): HostedPath[] {
	const found = new Map<string, Set<string>>();
	for (const { file, text } of workflows) {
		for (const match of text.matchAll(USES)) {
			const path = match[1]!;
			found.set(path, (found.get(path) ?? new Set()).add(file));
		}
	}
	return [...found]
		.map(([path, files]) => ({ path, files: [...files].sort() }))
		.sort((a, b) => a.path.localeCompare(b.path));
}
