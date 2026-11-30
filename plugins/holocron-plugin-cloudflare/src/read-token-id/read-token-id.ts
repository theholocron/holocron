import { ProviderApiError } from "@theholocron/cli";

import type { PluginContext } from "../index.js";

/**
 * The id of the Cloudflare token this plugin was built with, from `GET /user/tokens/verify` (`result.id`), the id
 * `provider cloudflare revoke` takes. A token with `User: API Tokens Read` can ask; an account or zone token is refused
 * with a 401 or 403, which is `undefined` ("Cloudflare cannot say"), not a failure. Any other failure is thrown. No
 * token value is read or returned.
 */
export async function readCloudflareTokenId(ctx: PluginContext): Promise<string | undefined> {
	try {
		return (await ctx.client().tokens.verify()).id || undefined;
	} catch (err) {
		if (err instanceof ProviderApiError && (err.status === 401 || err.status === 403)) return undefined;
		throw err;
	}
}
