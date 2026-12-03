import type { RevokeTokenInput, RevokeTokenResult } from "@theholocron/cli";

import type { PluginContext } from "../index.js";

const AFTER =
	"anything still using the token stops working; make sure its replacement is in place (`holocron sync secrets --env <layer>`)";

/**
 * Deletes a Cloudflare API token by its id through `DELETE /user/tokens/{token_id}` (needs `API Tokens: Write`). It
 * first asks `GET /user/tokens/verify` which token the call is made with and refuses that id, because deleting it would
 * lock the run out; an account or zone token is refused by that endpoint, so there the plugin cannot tell and relies on
 * Cloudflare. A 404 means the token is already gone (`revoked: false`); any other failure is thrown. No value is read or
 * returned.
 */
export async function revokeCloudflareToken(ctx: PluginContext, input: RevokeTokenInput): Promise<RevokeTokenResult> {
	const client = ctx.client();
	let ownId: string | undefined;
	try {
		ownId = (await client.tokens.verify()).id;
	} catch {
		ownId = undefined;
	}
	if (ownId === input.id) {
		throw new Error(
			`\`${input.id}\` is the token this call is made with; deleting it would lock the run out. Run it with another token (--token cloudflare=<value>)`
		);
	}
	try {
		await client.tokens.delete(input.id);
	} catch (err) {
		if ((err as { status?: number }).status === 404) {
			return { revoked: false, notes: ["Cloudflare has no token with that id, so there is nothing to delete"] };
		}
		throw err;
	}
	return {
		revoked: true,
		notes: [
			`deleted token ${input.id}; ${AFTER}`,
			...(ownId === undefined
				? ["could not tell whether this was the token in use (an account or zone token cannot ask Cloudflare)"]
				: []),
		],
	};
}
