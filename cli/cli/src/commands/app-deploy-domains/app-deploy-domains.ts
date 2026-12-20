import { style } from "@theholocron/kyber/ui";

import { checkDomainAssigned } from "../app-domain-assigned/index.js";
import type { CheckDeployedDomainsInput } from "./app-deploy-domains.type.js";

/**
 * After a git-source deployment is ready, checks that the custom domains that should serve it do (#3388). For
 * `production` that is the app's declared `domain`, and a domain that was held back (by a failed deployment check) is a
 * failure: the deployment is ready but production did not move. A preview is staged by design, so the production
 * domain is never read for one; the app's `branchDomains` for the branch the preview was labelled with are, and one that
 * did not move is only a warning. Prints one line for each host and returns the failure messages, none when every host
 * serves the deployment or nothing was to be checked.
 *
 * @param input - The provider, the target, the domains, the ready deployment's id and how long to wait.
 */
export async function checkDeployedDomains(input: CheckDeployedDomainsInput): Promise<string[]> {
	const production = input.target === "production";
	let hosts: string[] = [];
	if (production && input.domain) hosts = [input.domain];
	if (!production && input.branch) {
		hosts = (input.deployment.branchDomains ?? [])
			.filter((branchDomain) => branchDomain.gitBranch === input.branch)
			.map((branchDomain) => branchDomain.domain);
	}
	const failures: string[] = [];
	for (const domain of hosts) {
		const checked = await checkDomainAssigned({
			deployment: input.deployment,
			domain,
			deploymentId: input.deploymentId,
			wait: input.wait,
		});
		if (checked.status !== "fail") {
			input.print(`  ${style.dim(checked.message)}`);
		} else if (production) {
			failures.push(checked.message);
		} else {
			input.print(`  ${style.warn(checked.message)}`);
		}
	}
	return failures;
}
