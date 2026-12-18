import type { DnsRecordRequest } from "../../../plugin/index.js";
import { runStep } from "../run-step/index.js";
import type { EnsureProjectDomainInput } from "./ensure-project-domain.type.js";

/**
 * Attaches a domain to a deployment project and makes the record the provider asks for (the one `ensureCustomDomain()`
 * hands back, when it hands one back and a `dns` provider is configured). Idempotent, and a provider without
 * `ensureCustomDomain` leaves nothing to do. The one place `holocron setup` and `holocron new instance` do it, so an
 * instance's domain is made the way an app's is (spec `tech-new-instance-command`).
 */
export async function ensureProjectDomain(input: EnsureProjectDomainInput): Promise<void> {
	const { deploy, project, hostname, gitBranch, dryRun, report } = input;
	if (!deploy.ensureCustomDomain) return;
	const made: { record: DnsRecordRequest | null } = { record: null };
	report(
		await runStep(
			"deployment",
			`ensureCustomDomain ${hostname}${gitBranch ? ` (branch ${gitBranch})` : ""}`,
			dryRun,
			async () => {
				made.record = gitBranch
					? await deploy.ensureCustomDomain!(project, hostname, { gitBranch })
					: await deploy.ensureCustomDomain!(project, hostname);
			}
		)
	);

	const dns = made.record ? input.dns() : undefined;
	if (made.record && dns) {
		const dnsRecord = made.record;
		report(
			await runStep("dns", `upsertRecord ${dnsRecord.record.name}`, dryRun, async () => {
				await dns.upsertRecord(dnsRecord.zone, { ...dnsRecord.record, ttl: 1 });
			})
		);
	}
}
