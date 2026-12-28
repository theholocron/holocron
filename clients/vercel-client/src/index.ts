import { aliases } from "./aliases/aliases.js";
import { billing } from "./billing/billing.js";
import { deployments } from "./deployments/deployments.js";
import { domains } from "./domains/domains.js";
import { env } from "./env/env.js";
import { flags } from "./flags/flags.js";
import { projects } from "./projects/projects.js";
import { user } from "./user/user.js";
import { createVercelRestClient, type VercelClientOptions } from "./utils.js";
import { webhooks } from "./webhooks/webhooks.js";

export type { VercelAlias } from "./aliases/aliases.js";
export type { VercelCharge, VercelChargesRange } from "./billing/billing.js";
export type {
	VercelCreateDeploymentInput,
	VercelDeployFile,
	VercelDeployment,
	VercelDeploymentCheck,
	VercelDeploymentState,
	VercelDeploymentTarget,
	VercelTriggerDeploymentInput,
} from "./deployments/deployments.js";
export type {
	VercelAddDomainResult,
	VercelDomain,
	VercelDomainConfig,
	VercelDomainConfigRecommendation,
	VercelDomainOptions,
	VercelDomainsResponse,
	VercelDomainVerification,
} from "./domains/domains.js";
export type { VercelEnvTarget, VercelEnvVar, VercelEnvVarsResponse } from "./env/env.js";
export type {
	VercelCreateFlagInput,
	VercelFlag,
	VercelFlagEnvironment,
	VercelFlagKind,
	VercelFlagOutcome,
	VercelFlagVariant,
	VercelUpdateFlagInput,
} from "./flags/flags.js";
export { VERCEL_FLAG_ENVIRONMENTS } from "./flags/flags.js";
export type {
	VercelCreateProjectInput,
	VercelProject,
	VercelProjectLink,
	VercelProjectsResponse,
	VercelUpdateProjectInput,
} from "./projects/projects.js";
export type {
	VercelCreatedToken,
	VercelCreateTokenInput,
	VercelToken,
	VercelTokenResponse,
	VercelUser,
	VercelUserResponse,
} from "./user/user.js";
export type { VercelClientOptions } from "./utils.js";
export type { VercelCreatedWebhook, VercelCreateWebhookInput, VercelWebhook } from "./webhooks/webhooks.js";

/** Create a Vercel client with `aliases`, `billing`, `deployments`, `domains`, `env`, `projects`, `user` and `webhooks` groups, all sharing one REST client built from `opts`. */
export function createVercelClient(opts: VercelClientOptions) {
	const rest = createVercelRestClient(opts);
	return {
		aliases: aliases(rest),
		billing: billing(opts),
		deployments: deployments(rest),
		domains: domains(rest),
		env: env(rest),
		flags: flags(rest),
		projects: projects(rest),
		user: user(rest),
		webhooks: webhooks(rest),
	};
}

/** The client `createVercelClient()` returns. */
export type VercelClient = ReturnType<typeof createVercelClient>;
