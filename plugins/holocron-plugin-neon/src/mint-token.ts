import { type MintTokenInput, type MintTokenResult, tokenExpectations } from "@theholocron/cli";

import { resolveToken, tokens } from "./auth.js";
import { createNeonClient } from "./rest.js";

/** What `mintNeonToken()` needs besides the bootstrap token: the test overrides of the client. */
export interface MintNeonTokenOptions {
	/** The bootstrap API key that makes the new one. */
	token: string;
	baseUrl?: string;
	fetch?: typeof fetch;
}

/**
 * Makes a Neon personal API key through `POST /api_keys`. Neon cannot limit a key by permission or give it an expiry, so
 * the key reaches everything the user does and a note says so; a layer the plugin declares no token for is refused
 * (nothing is made). The value is returned, never printed.
 */
export async function mintNeonToken(input: MintTokenInput, options: MintNeonTokenOptions): Promise<MintTokenResult> {
	if (!tokenExpectations(tokens, { layer: input.layer })[0]) {
		throw new Error(`the Neon API key is not declared for \`${input.layer}\`, so none is made for it`);
	}
	const created = await createNeonClient({
		token: options.token,
		baseUrl: options.baseUrl,
		fetch: options.fetch,
	}).apiKeys.create(input.name);
	if (!created.key) throw new Error("Neon made the key but returned no value");
	return {
		value: created.key,
		envName: resolveToken.token.envName,
		...(created.id === undefined ? {} : { id: String(created.id) }),
		notes: [
			"Neon cannot limit an API key by permission: this one reaches everything the user does, so hold it only in the layers that need it",
			"Neon API keys have no expiry: revoke the old key in the Neon console (Account settings, API keys) after the new one is in use",
		],
	};
}
