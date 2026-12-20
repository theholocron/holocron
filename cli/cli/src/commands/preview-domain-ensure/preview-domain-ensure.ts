import { errorMessage } from "@theholocron/misc-utils";

import { matchesPreviewDomain } from "../matches-preview-domain/index.js";
import { missingTokenReason } from "../missing-token/index.js";
import { previewDomainPattern } from "../preview-domain-pattern/index.js";
import { previewHostname } from "../preview-hostname/index.js";
import type { EnsurePreviewDomainInput, PreviewDomainReport } from "./preview-domain-ensure.type.js";

/**
 * Makes the address of one pull request's preview: attaches the host the deployment provider's `previewDomain` pattern
 * gives for this app and branch, assigned to the branch, and puts the record the provider asks for into the `dns`
 * provider as a DNS-only record. Both calls are probe-then-act, so a second push changes nothing. Never throws: a
 * failure is a `fail` report.
 */
export async function ensurePreviewDomain(input: EnsurePreviewDomainInput): Promise<PreviewDomainReport> {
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
		if (!deployment.ensureCustomDomain) {
			return { status: "skip", hostname, message: `${deployment.providerName} cannot attach a custom domain` };
		}
		if (input.dryRun) {
			return { status: "dry-run", hostname, message: `would: attach ${hostname} to branch ${input.branch}` };
		}
		const request = await deployment.ensureCustomDomain(input.project, hostname, { gitBranch: input.branch });
		if (!request) return { status: "ok", hostname, message: `${hostname} serves branch ${input.branch}` };
		if (!dns) {
			return {
				status: "ok",
				hostname,
				message: `${hostname} serves branch ${input.branch}; no dns provider, so make ${request.record.type} ${request.record.name} yourself`,
			};
		}
		await dns.upsertRecord(request.zone, { ...request.record, proxied: false });
		return {
			status: "ok",
			hostname,
			message: `${hostname} serves branch ${input.branch} (${request.record.type} in ${request.zone})`,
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
