import { createVercelClient } from "./rest.js";

/** What `readVercelTokenId()` needs besides the token: the test overrides of the client. */
export interface ReadVercelTokenIdOptions {
	baseUrl?: string;
	fetch?: typeof fetch;
}

/**
 * The id of the Vercel token this plugin was built with, from `GET /v5/user/tokens/current` (`token.id`), the id
 * `provider vercel revoke` takes. `undefined` when Vercel describes no token or gives it no id; a refusal is thrown.
 * No token value is read or returned.
 */
export async function readVercelTokenId(token: string, opts: ReadVercelTokenIdOptions): Promise<string | undefined> {
	const client = createVercelClient({ token, baseUrl: opts.baseUrl, fetch: opts.fetch });
	return (await client.user.currentToken()).token?.id || undefined;
}
