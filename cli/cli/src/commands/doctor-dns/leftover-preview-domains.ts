import type { CheckRow } from "@theholocron/kyber/ui";
import { errorMessage } from "@theholocron/misc-utils";

import type { Deployment, Source } from "../../plugin/index.js";
import { matchesPreviewDomain } from "../matches-preview-domain/index.js";
import { previewDomainPattern } from "../preview-domain-pattern/index.js";

const ID = "dns-preview-domains";
const TITLE = "per-pull-request preview domains are removed with their pull request";

/**
 * The preview domains a closed pull request left behind: a host the deployment's `previewDomain` pattern gives, assigned
 * to a branch that has no open pull request. An information row (a `skip`, never a `fail`): the cleanup on close did
 * not run (a fork, a missing token). Nothing is deleted here. `undefined` when the provider has no `previewDomain`.
 */
export async function leftoverPreviewDomains(
	deployment: Deployment,
	source: Source | undefined,
	project: string
): Promise<CheckRow | undefined> {
	if (deployment.previewDomain === undefined) return undefined;
	const row = (status: CheckRow["status"], detail: string, problems: string[] = []): CheckRow => ({
		id: ID,
		title: TITLE,
		status,
		detail,
		problems,
	});
	try {
		const pattern = previewDomainPattern(deployment.previewDomain, "deployment option `previewDomain`");
		if (!deployment.listBranchDomains) return row("skip", `${deployment.providerName} cannot list branch domains`);
		const made = (await deployment.listBranchDomains(project)).filter(
			(d) => d.gitBranch !== null && matchesPreviewDomain(pattern, d.domain)
		);
		if (made.length === 0) return row("ok", "no preview domains");
		if (!source?.listPullRequests)
			return row("skip", `${made.length} preview domain(s); no source provider to tell which are open`);
		const open = new Set((await source.listPullRequests("open")).map((pr) => pr.branch));
		const left = made.filter((d) => !open.has(d.gitBranch!));
		if (left.length === 0) return row("ok", `${made.length} preview domain(s), each for an open pull request`);
		return row(
			"skip",
			`${left.length} preview domain(s) left behind by a closed pull request`,
			left.map((d) => `${d.domain} (branch ${d.gitBranch})`)
		);
	} catch (err) {
		return row("fail", errorMessage(err));
	}
}
