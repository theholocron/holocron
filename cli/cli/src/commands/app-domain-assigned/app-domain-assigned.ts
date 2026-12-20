import { errorMessage } from "@theholocron/misc-utils";

import type { CheckDomainAssignedInput, DomainAssignment } from "./app-domain-assigned.type.js";
import { heldDomainMessage } from "./held-domain-message.js";

/** Reads of the domain before it gives up, and the wait between two of them (16 seconds in all). */
const DEFAULT_ATTEMPTS = 5;
const DEFAULT_INTERVAL_MS = 4_000;

/**
 * After a deployment is ready, checks that the custom domain serves it. The provider assigns a domain while it builds, so
 * by then it has normally moved, and a short bounded wait covers one that is a moment behind. A domain that does not
 * move is held back by a failed deployment check (a ready deployment whose domain stays on the previous one), and the
 * deployment is read again for the checks and the link to its page. This only reads: it never promotes or assigns the
 * domain, because a promote forces past the checks.
 *
 * @param input - The provider, the domain, the id of the ready deployment and how long to wait.
 */
export async function checkDomainAssigned(input: CheckDomainAssignedInput): Promise<DomainAssignment> {
	const { deployment, domain, deploymentId } = input;
	if (!deployment.domainDeployment) {
		return {
			status: "skipped",
			message: `${deployment.providerName} cannot say which deployment ${domain} serves, so it was not checked`,
		};
	}
	const attempts = Math.max(1, input.wait?.attempts ?? DEFAULT_ATTEMPTS);
	const intervalMs = input.wait?.intervalMs ?? DEFAULT_INTERVAL_MS;
	const sleep = input.wait?.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
	let served: string | null;
	for (let attempt = 1; ; attempt++) {
		try {
			served = await deployment.domainDeployment(domain);
		} catch (err) {
			return { status: "fail", message: `cannot read which deployment ${domain} serves: ${errorMessage(err)}` };
		}
		if (served === deploymentId) return { status: "ok", message: `${domain} serves ${deploymentId}` };
		if (attempt >= attempts) break;
		await sleep(intervalMs);
	}
	const record = await deployment.getDeployment(deploymentId).catch(() => undefined);
	return {
		status: "fail",
		message: heldDomainMessage({
			providerName: deployment.providerName,
			domain,
			deploymentId,
			served,
			record,
		}),
	};
}
