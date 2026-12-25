/**
 * `verifyToken` — plugin-level export used by `holocron new token` and `holocron check token`. Better Auth has no
 * "is this key valid?" route of its own in the docs read for spec `tech-better-auth-provider`, so it asks for one user
 * of the admin list. That proves the key reaches `/admin/*`, which is what every other method needs. A refused key is
 * a 401 or 403.
 */

import type { VerifyTokenResult } from "@theholocron/cli";
import { errorMessage } from "@theholocron/misc-utils";

import { createBetterAuthClient } from "./rest.js";

export interface VerifyTokenOptions {
	/** The application's address. */
	baseUrl: string;
	/** The path Better Auth is served under. Defaults to `/api/auth`. */
	basePath?: string;
	fetch?: typeof fetch;
}

/** Checks an API key by listing one user and reports the application and its user count, or why it was rejected. */
export async function verifyToken(token: string, opts: VerifyTokenOptions): Promise<VerifyTokenResult> {
	const client = createBetterAuthClient({
		token,
		url: opts.baseUrl,
		basePath: opts.basePath,
		fetch: opts.fetch,
	});
	try {
		const page = await client.users.list({ limit: 1 });
		return { ok: true, subject: `${opts.baseUrl} (${page.total} users)` };
	} catch (err) {
		return { ok: false, message: errorMessage(err) };
	}
}
