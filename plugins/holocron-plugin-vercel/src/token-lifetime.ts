import type { TokenLifetime } from "@theholocron/cli";

import { createVercelClient } from "./rest.js";

/** What `tokenLifetime()` needs besides the token: the test overrides of the client. */
export interface TokenLifetimeOptions {
	baseUrl?: string;
	fetch?: typeof fetch;
}

/** An ISO time of Vercel's millisecond timestamp, or nothing when it is absent or not a time. */
const iso = (ms: number | undefined): string | undefined => {
	if (ms === undefined) return undefined;
	const date = new Date(ms);
	return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};

/**
 * When the Vercel token in use was made and when it stops working, from `GET /v5/user/tokens/current`. `undefined`
 * when Vercel describes no token (a response with no `token`). A refusal is thrown: `provider vercel whoami` turns it
 * into a skipped rotation row, so a token that cannot read its own description is never reported as failing.
 */
export async function tokenLifetime(
	token: string,
	opts: TokenLifetimeOptions = {}
): Promise<TokenLifetime | undefined> {
	const client = createVercelClient({ token, baseUrl: opts.baseUrl, fetch: opts.fetch });
	const described = (await client.user.currentToken()).token;
	if (!described) return undefined;
	const createdAt = iso(described.createdAt);
	const expiresAt = iso(described.expiresAt);
	return { ...(createdAt ? { createdAt } : {}), ...(expiresAt ? { expiresAt } : {}) };
}
