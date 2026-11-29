import { type MintTokenInput, type MintTokenResult, tokenExpectations } from "@theholocron/cli";

import { resolveToken, tokens } from "./auth.js";
import { createVercelClient } from "./rest.js";

/** What `mintVercelToken()` needs besides the bootstrap token: the test overrides of the client. */
export interface MintVercelTokenOptions {
	/** The bootstrap token that makes the new one. */
	token: string;
	baseUrl?: string;
	fetch?: typeof fetch;
}

const DAY_MS = 86_400_000;

/**
 * Makes a Vercel account token through `POST /v3/user/tokens`, expiring after the layer's declared rotation. Vercel
 * cannot limit an account token by permission, so it reaches everything the account does, and a note says so; a layer
 * the plugin declares no token for is refused (nothing is made). The value is returned, never printed.
 */
export async function mintVercelToken(
	input: MintTokenInput,
	options: MintVercelTokenOptions
): Promise<MintTokenResult> {
	const declared = tokenExpectations(tokens, { layer: input.layer })[0];
	if (!declared) {
		throw new Error(`the Vercel token is not declared for \`${input.layer}\`, so none is made for it`);
	}
	const now = (input.now ?? (() => new Date()))();
	const days = input.expiresInDays ?? declared.rotation.maxAgeDays;
	const expiresAt = now.getTime() + days * DAY_MS;
	const created = await createVercelClient({
		token: options.token,
		baseUrl: options.baseUrl,
		fetch: options.fetch,
	}).user.createToken({
		name: input.name,
		expiresAt,
	});
	if (!created.bearerToken) throw new Error("Vercel made the token but returned no value");
	return {
		value: created.bearerToken,
		envName: resolveToken.token.envName,
		...(created.token?.id ? { id: created.token.id } : {}),
		expiresAt: new Date(expiresAt).toISOString(),
		notes: [
			"Vercel cannot limit an account token by permission: this one reaches everything the account does, so hold it only in the layers that need it",
		],
	};
}
