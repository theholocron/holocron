import { errorMessage } from "@theholocron/misc-utils";

import { matchesPreviewDomain } from "../matches-preview-domain/index.js";
import { missingTokenReason } from "../missing-token/index.js";
import type { EnsurePreviewDomainInput, PreviewDomainReport } from "../preview-domain-ensure/index.js";
import { previewDomainPattern } from "../preview-domain-pattern/index.js";
import { previewHostname } from "../preview-hostname/index.js";

const sameName = (a: string, b: string): boolean =>
	a.toLowerCase().replace(/\.$/, "") === b.toLowerCase().replace(/\.$/, "");

/**
 * Takes a closed pull request's preview address away: detaches the host the pattern gives for this app and branch and
 * deletes its `CNAME` record from the pattern's zone. It removes only a host that matches the pattern, is attached to
 * this project and is assigned to this branch (one on another branch, or on none, is left and said), and of the zone
 * only the one `CNAME` of that exact name. Never throws: a failure is a `fail` report.
 */
export async function removePreviewDomain(input: EnsurePreviewDomainInput): Promise<PreviewDomainReport> {
	const { deployment, dns } = input;
	let hostname: string | undefined;
	try {
		const pattern = previewDomainPattern(deployment.previewDomain, "deployment option `previewDomain`");
		hostname = previewHostname(pattern, { branch: input.branch, app: input.app });
		if (!matchesPreviewDomain(pattern, hostname, input.app)) {
			return {
				status: "fail",
				hostname,
				message: `${hostname} is not a host the pattern ${pattern.pattern} makes`,
			};
		}
		if (!deployment.listBranchDomains || !deployment.removeCustomDomain) {
			return { status: "skip", hostname, message: `${deployment.providerName} cannot list or remove domains` };
		}
		const attached = (await deployment.listBranchDomains(input.project)).find((d) => sameName(d.domain, hostname!));
		if (attached && attached.gitBranch !== input.branch) {
			return {
				status: "skip",
				hostname,
				message: `${hostname} is assigned to ${attached.gitBranch ?? "no branch"}, not ${input.branch}: left alone`,
			};
		}
		const records = dns
			? (await dns.listRecords(pattern.zone)).filter((r) => r.type === "CNAME" && sameName(r.name, hostname!))
			: [];
		if (input.dryRun) {
			return {
				status: "dry-run",
				hostname,
				message: `would: remove ${hostname}${records.length ? " and its record" : ""}`,
			};
		}
		const removed = attached ? await deployment.removeCustomDomain(input.project, hostname) : false;
		let deleted = 0;
		for (const record of records) {
			if (!record.id) continue;
			await dns!.deleteRecord(pattern.zone, record.id);
			deleted++;
		}
		if (!removed && deleted === 0) return { status: "ok", hostname, message: `${hostname} was already gone` };
		return {
			status: "ok",
			hostname,
			message: `removed ${hostname}${removed ? "" : " (domain already gone)"}${deleted ? `, ${deleted} record${deleted === 1 ? "" : "s"}` : ""}`,
		};
	} catch (err) {
		const noToken = missingTokenReason(err);
		if (noToken !== undefined) {
			// A missing DNS token is no reason to fail a preview or its cleanup: the host and record are left as they are.
			return {
				status: "skip",
				// An auth error only comes from the dns or deployment call, which runs after the host is made.
				hostname: String(hostname),
				message: `${String(hostname)}: no DNS token (HOLOCRON_CLOUDFLARE_TOKEN), so its record was left alone: ${noToken}`,
			};
		}
		return { status: "fail", ...(hostname ? { hostname } : {}), message: errorMessage(err) };
	}
}
