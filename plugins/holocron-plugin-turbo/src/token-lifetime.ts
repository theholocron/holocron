import type { TokenLifetime } from "@theholocron/cli";
import { ProviderApiError } from "@theholocron/cli";

import { createTurboClient } from "./rest.js";

/** What `tokenLifetime()` needs besides the token: the test overrides of the client. */
export interface TokenLifetimeOptions {
	/** Override base URL for tests. */
	baseUrl?: string;
	/** Override `fetch` for tests. */
	fetch?: typeof fetch;
}

/** An ISO time of Vercel's millisecond timestamp; absent or not a time gives an empty object. */
function isoField(key: keyof TokenLifetime, ms: number | undefined): Partial<TokenLifetime> {
	const time = new Date(ms ?? Number.NaN);
	return Number.isNaN(time.getTime()) ? {} : { [key]: time.toISOString() };
}

/**
 * When the Turbo token (a Vercel token) was made and when it stops working, from `GET /v5/user/tokens/current`.
 * `undefined` when Vercel describes no token, or when it refuses the read (401 or 403: a token that cannot read its
 * own description), so the rotation row says the provider does not expose it. Any other failure is thrown.
 */
export async function tokenLifetime(
	token: string,
	opts: TokenLifetimeOptions = {}
): Promise<TokenLifetime | undefined> {
	const client = createTurboClient({ token, baseUrl: opts.baseUrl, fetch: opts.fetch });
	try {
		const { token: described } = await client.token.current();
		return (
			described && {
				...isoField("createdAt", described.createdAt),
				...isoField("expiresAt", described.expiresAt),
			}
		);
	} catch (err) {
		if (err instanceof ProviderApiError && (err.status === 401 || err.status === 403)) return undefined;
		throw err;
	}
}
