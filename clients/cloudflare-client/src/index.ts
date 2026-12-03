import { alerting } from "./alerting/alerting.js";
import { dns } from "./dns/dns.js";
import { pages } from "./pages/pages.js";
import { tokens } from "./tokens/tokens.js";
import { tunnels } from "./tunnels/tunnels.js";
import { type CloudflareClientOptions, createCloudflareRestClient } from "./utils.js";
import { workers } from "./workers/workers.js";
import { zones } from "./zones/zones.js";

export type {
	CfNotificationPolicy,
	CfNotificationPolicyInput,
	CfPolicyMechanisms,
	CfWebhookDestination,
	CfWebhookDestinationInput,
} from "./alerting/alerting.js";
export type { CfDnsRecord, CfDnsRecordInput, CfDnsRecordType } from "./dns/dns.js";
export type {
	CfPagesDeployment,
	CfPagesDeploymentStage,
	CfPagesDomain,
	CfPagesEnvConfig,
	CfPagesEnvVar,
	CfPagesEnvVarType,
	CfPagesProject,
	CfPagesProjectInput,
} from "./pages/pages.js";
export type {
	CfCreatedToken,
	CfCreateTokenInput,
	CfDeletedToken,
	CfPermissionGroup,
	CfTokenPolicy,
	CfTokenVerification,
} from "./tokens/tokens.js";
export type { CfIngressRule, CfTunnel, CfTunnelConfig } from "./tunnels/tunnels.js";
export type { CfEnvelope, CloudflareClientOptions } from "./utils.js";
export type { CfWorkerDeployment, CfWorkerRoute, CfWorkerScript, CfWorkerSecret } from "./workers/workers.js";
export type { CfZone } from "./zones/zones.js";

/** Creates a Cloudflare API client with `alerting`, `dns`, `pages`, `zones`, `tunnels`, `tokens` and `workers` groups. */
export function createCloudflareClient(opts: CloudflareClientOptions) {
	const rest = createCloudflareRestClient(opts);
	return {
		alerting: alerting(rest),
		dns: dns(rest),
		pages: pages(rest),
		zones: zones(rest),
		tunnels: tunnels(rest),
		tokens: tokens(rest),
		workers: workers(rest, opts),
	};
}

/** The client returned by `createCloudflareClient`. */
export type CloudflareClient = ReturnType<typeof createCloudflareClient>;
