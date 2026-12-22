import { errorMessage } from "@theholocron/misc-utils";

import type { Deployment } from "../../plugin/index.js";
import type { PreviewApiEnvReport } from "../preview-api-env-ensure/index.js";

/**
 * Takes a pull request's API address back out of its web or admin preview (#3420): removes the variable `name` that is
 * scoped to the pull request's branch, and no other. Run when the pull request closes and, on a deploy where the API
 * label is gone, before the build, so the preview calls the project's own value again. A branch with no such variable
 * is a success, so a second run changes nothing. Never throws.
 */
export async function removePreviewApiEnv(input: {
	deployment: Deployment;
	/** The deployment project the variable is in. */
	project: string;
	/** The variable's name. */
	name: string;
	/** The pull request's head branch. */
	branch: string;
	dryRun?: boolean;
}): Promise<PreviewApiEnvReport> {
	const { deployment } = input;
	if (!deployment.removeBranchEnvVar) {
		return { status: "skip", message: `${deployment.providerName} has no branch-scoped variables` };
	}
	if (input.dryRun) {
		return { status: "dry-run", message: `would: remove ${input.name} for branch ${input.branch}` };
	}
	try {
		const removed = await deployment.removeBranchEnvVar(input.project, input.name, input.branch);
		return {
			status: "ok",
			message: removed
				? `${input.name} removed for branch ${input.branch}`
				: `${input.name} has no value of its own for branch ${input.branch}`,
		};
	} catch (err) {
		return { status: "fail", message: `${input.name}: ${errorMessage(err)}` };
	}
}
