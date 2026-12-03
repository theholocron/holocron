import { ProviderApiError, type RevokeTokenInput, type RevokeTokenResult } from "@theholocron/cli";

import { createNeonClient } from "./rest.js";

/** What `revokeNeonToken()` needs besides the id: the token the call is made with and the test overrides. */
export interface RevokeNeonTokenOptions {
	/** The API key the call is made with. */
	token: string;
	baseUrl?: string;
	fetch?: typeof fetch;
}

/**
 * Revokes a Neon personal API key through `DELETE /api_keys/{key_id}`. A key Neon does not have (404) is
 * `revoked: false`; any other refusal throws. Neon has no call that says which key is in use, so the plugin cannot
 * refuse the key the call is made with: a note says so.
 */
export async function revokeNeonToken(
	input: RevokeTokenInput,
	options: RevokeNeonTokenOptions
): Promise<RevokeTokenResult> {
	const client = createNeonClient({ token: options.token, baseUrl: options.baseUrl, fetch: options.fetch });
	try {
		await client.apiKeys.revoke(input.id);
	} catch (error) {
		if (error instanceof ProviderApiError && error.status === 404) {
			return { revoked: false, notes: [`Neon has no API key ${input.id}: nothing to revoke`] };
		}
		throw error;
	}
	return {
		revoked: true,
		notes: [
			"Neon cannot say which key a call is made with, so this did not check that the key revoked is not the one in use: if it was, the next call fails",
			"anything still using the revoked key stops working",
		],
	};
}
