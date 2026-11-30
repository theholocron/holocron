import { environments } from "./environments/environments.js";
import { me } from "./me/me.js";
import { projects } from "./projects/projects.js";
import { secrets } from "./secrets/secrets.js";
import { serviceTokens } from "./service-tokens/service-tokens.js";
import { createDopplerRestClient, type DopplerClientOptions } from "./utils.js";
import { webhooks } from "./webhooks/webhooks.js";

export type { DopplerEnvironment, DopplerEnvironmentsResponse } from "./environments/environments.js";
export type { DopplerMe } from "./me/me.js";
export type { DopplerProject, DopplerProjectResponse } from "./projects/projects.js";
export type { DopplerSecret, DopplerSecretsMap, DopplerSecretValue } from "./secrets/secrets.js";
export type {
	DopplerDeleteResponse,
	DopplerServiceToken,
	DopplerServiceTokenInput,
} from "./service-tokens/service-tokens.js";
export type { DopplerClientOptions } from "./utils.js";
export type { DopplerWebhook, DopplerWebhookInput, DopplerWebhooksResponse } from "./webhooks/webhooks.js";

/** Creates a Doppler API client with `environments`, `me`, `projects`, `secrets`, `serviceTokens` and `webhooks` groups, all sharing one REST client. */
export function createDopplerClient(opts: DopplerClientOptions) {
	const rest = createDopplerRestClient(opts);
	return {
		environments: environments(rest),
		me: me(rest),
		projects: projects(rest),
		secrets: secrets(rest),
		serviceTokens: serviceTokens(rest),
		webhooks: webhooks(rest),
	};
}

/** The client `createDopplerClient` returns. */
export type DopplerClient = ReturnType<typeof createDopplerClient>;
