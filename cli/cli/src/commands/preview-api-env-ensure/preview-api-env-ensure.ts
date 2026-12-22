import { errorMessage } from "@theholocron/misc-utils";

import { previewDomainPattern } from "../preview-domain-pattern/index.js";
import { previewHostname } from "../preview-hostname/index.js";
import type { EnsurePreviewApiEnvInput, PreviewApiEnvReport } from "./preview-api-env-ensure.type.js";

/**
 * Points one pull request's web or admin preview at the same pull request's API preview (#3420): sets the variable
 * `name` in the project's Preview scope for the pull request's branch only, to the `https://` address the deployment's
 * `previewDomain` gives the API app for that branch. The address is made from the pattern and the branch alone, so the
 * API's own preview need not exist yet (a web preview built first calls a host that answers once the API is deployed),
 * and nothing is waited for. Probe-then-act in the provider, so a second push changes nothing. Never throws: a failure
 * is a `fail` report, and the deploy it ran before is the caller's to refuse.
 */
export async function ensurePreviewApiEnv(input: EnsurePreviewApiEnvInput): Promise<PreviewApiEnvReport> {
	const { deployment } = input;
	try {
		const pattern = previewDomainPattern(deployment.previewDomain, "deployment option `previewDomain`");
		if (!pattern.label.includes("<app>")) {
			return {
				status: "fail",
				message: `${pattern.pattern} has no <app>, so it cannot name the host of the "${input.apiApp}" preview apart from this app's own`,
			};
		}
		const url = `https://${previewHostname(pattern, { branch: input.branch, app: input.apiApp })}`;
		if (!deployment.setBranchEnvVar) {
			return { status: "skip", message: `${deployment.providerName} has no branch-scoped variables` };
		}
		if (input.dryRun) {
			return {
				status: "dry-run",
				url,
				message: `would: set ${input.name} to ${url} for branch ${input.branch}`,
			};
		}
		await deployment.setBranchEnvVar(input.project, input.name, url, input.branch);
		return { status: "ok", url, message: `${input.name} is ${url} for branch ${input.branch}` };
	} catch (err) {
		return { status: "fail", message: `${input.name}: ${errorMessage(err)}` };
	}
}
