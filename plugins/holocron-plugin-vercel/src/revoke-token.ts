import { ProviderApiError, type RevokeTokenInput, type RevokeTokenResult } from "@theholocron/cli";

import { createVercelClient } from "./rest.js";

/** What `revokeVercelToken()` needs besides the id: the token the call is made with and the test overrides of the client. */
export interface RevokeVercelTokenOptions {
	/** The token the request is made with. */
	token: string;
	baseUrl?: string;
	fetch?: typeof fetch;
}

/**
 * Deletes a Vercel account token through `DELETE /v3/user/tokens/{tokenId}`. It fails closed on the token in use:
 * Vercel lets a token delete itself (and reads the id `current` as itself), which would lock the run out, so the
 * word `current` is refused and the id is compared with the one `GET /v5/user/tokens/current` gives for the token the
 * call is made with. When that read fails or names no id, nothing is deleted, because the plugin cannot tell. A token
 * Vercel does not have (404) is `revoked: false`; any other refusal is thrown. No token value is read or returned.
 */
export async function revokeVercelToken(
	input: RevokeTokenInput,
	options: RevokeVercelTokenOptions
): Promise<RevokeTokenResult> {
	if (input.id.toLowerCase() === "current") {
		throw new Error("`current` is the token this call is made with, so it is not deleted: name the token's own id");
	}
	const client = createVercelClient({ token: options.token, baseUrl: options.baseUrl, fetch: options.fetch });
	const own = await client.user.currentToken().then(
		(described) => described.token?.id,
		() => undefined
	);
	if (!own) {
		throw new Error(
			"cannot tell which token this run uses (Vercel did not describe it), so none is deleted: run it with a different token"
		);
	}
	if (own === input.id) {
		throw new Error(
			"that is the token this run is made with: deleting it would lock the run out, so use another token"
		);
	}
	try {
		await client.user.deleteToken(input.id);
	} catch (err) {
		if (err instanceof ProviderApiError && err.status === 404) {
			return {
				revoked: false,
				notes: ["Vercel has no token with that id: it was already deleted, or never existed"],
			};
		}
		throw err;
	}
	return {
		revoked: true,
		notes: [
			"Anything still using that token stops working: if it was not replaced yet, run `holocron sync secrets --env <layer>` with the new one",
		],
	};
}
