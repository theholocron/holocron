import type { HeldDomainMessageInput } from "./app-domain-assigned.type.js";

/**
 * The failure line for a custom domain that did not move to a deployment that is ready: the domain, the deployment, what
 * the domain serves instead, the deployment checks that failed (name and state), the link to the deployment page when
 * the provider gave one, and the fix. A failed check holds a domain back and the provider's API gives its state but not
 * its message, so the fix is to read the check on the deployment page. Nothing is promoted for the person: a promote
 * forces the domain past the checks, which would hide the fault.
 *
 * @param input - The domain, the deployment, what the domain serves and the deployment as last read.
 */
export function heldDomainMessage(input: HeldDomainMessageInput): string {
	const { providerName, domain, deploymentId, served, record } = input;
	const failed = (record?.checks ?? []).filter((check) => check.state === "failed");
	const held = failed.length > 0;
	let why = "its deployment checks could not be read";
	if (record) why = "no deployment check is failed, so the domain may still be assigning";
	if (held) why = `failed checks: ${failed.map((check) => `${check.name} (${check.state})`).join(", ")}`;
	const page = record?.inspectUrl ? `, ${record.inspectUrl}` : "";
	return (
		`domain ${domain} was not assigned to deployment ${deploymentId} ` +
		`(${served ? `it still serves ${served}` : "it serves no deployment"}); ${why}. ` +
		`The fix is to read ${held ? "the failed check" : "the deployment's checks"} on the deployment page${page}, ` +
		`because ${providerName}'s API gives a check's state and not its message. ` +
		`Nothing was promoted: a promote forces the domain past the deployment checks, which would hide the fault.`
	);
}
