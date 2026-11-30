import { ProviderApiError, resolveValue, type RevokeTokenInput, type RevokeTokenResult } from "@theholocron/cli";
import { PREFIX } from "@theholocron/env-utils/lookup";

import { resolvePersonalToken } from "./auth.js";
import { createAxiomClient } from "./rest.js";

/** What `revokeAxiomToken()` reads from the plugin's options. */
export interface RevokeAxiomTokenOptions {
	/** Environment for resolving the org id and the personal token, and for tests. */
	env?: Record<string, string | undefined>;
	baseUrl?: string;
	fetch?: typeof fetch;
}

/**
 * Deletes an Axiom API token through `DELETE /v2/tokens/{id}`. Like minting it needs a personal access token
 * (`HOLOCRON_AXIOM_PERSONAL_TOKEN`) and the organization id (`HOLOCRON_AXIOM_ORG`) and refuses, before any call, when
 * either is missing. The call is made with the personal token, which is never an API token the plugin minted, so no
 * id can be the token in use. A token Axiom does not have (404) is `revoked: false`; any other refusal throws.
 */
export async function revokeAxiomToken(
	input: RevokeTokenInput,
	options: RevokeAxiomTokenOptions
): Promise<RevokeTokenResult> {
	const orgId = resolveValue(["AXIOM_ORG"], options.env, { prefix: PREFIX });
	if (!orgId) {
		throw new Error(
			"an Axiom organization id is required to revoke a token: set HOLOCRON_AXIOM_ORG (the `axiom-abcd` of your console URL)"
		);
	}
	const personal = resolvePersonalToken({ env: options.env });
	const client = createAxiomClient({ token: personal, orgId, baseUrl: options.baseUrl, fetch: options.fetch });
	const gone = await client.tokens.delete(input.id).then(
		() => true,
		(err: unknown) => {
			if (err instanceof ProviderApiError && err.status === 404) return false;
			throw err;
		}
	);
	return gone
		? {
				revoked: true,
				notes: [
					"anything that still ingests or queries with this token stops working: replace it where it is used (`holocron sync secrets`)",
				],
			}
		: { revoked: false, notes: [`Axiom has no token \`${input.id}\` (already deleted or expired)`] };
}
