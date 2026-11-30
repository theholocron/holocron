/**
 * `verifyToken` — plugin-level export used by `holocron new token` +
 * `holocron check token`. Hits `GET /v2/user` and translates the
 * response into the normalized `VerifyTokenResult` shape.
 */

import type { VerifyTokenResult } from "@theholocron/cli";
import { ProviderApiError } from "@theholocron/cli";
import { errorMessage } from "@theholocron/misc-utils";

import { createVercelClient } from "./rest.js";

export interface VerifyTokenOptions {
	baseUrl?: string;
	fetch?: typeof fetch;
}

/**
 * Checks a Vercel token by fetching the current user; the success subject is `user @` followed by the email, username, name or id, the failure carries the error message.
 *
 * A token scoped to one project cannot read the user (Vercel answers 403 or 404), so for those two answers the token is
 * judged by listing its projects instead and the subject is `scoped token (N projects)`. A 401, any other status and a
 * failed project list are still a rejected token, and the message then names both calls.
 */
export async function verifyToken(token: string, opts: VerifyTokenOptions = {}): Promise<VerifyTokenResult> {
	const client = createVercelClient({ token, baseUrl: opts.baseUrl, fetch: opts.fetch });
	try {
		const res = await client.user.get();
		const subject = res?.user?.email ?? res?.user?.username ?? res?.user?.name ?? res?.user?.id ?? "unknown";
		return { ok: true, subject: `user @ ${subject}` };
	} catch (err) {
		const message = errorMessage(err);
		if (!(err instanceof ProviderApiError && (err.status === 403 || err.status === 404)))
			return { ok: false, message };
		try {
			const { projects } = await client.projects.list();
			return { ok: true, subject: `scoped token (${projects.length} projects)` };
		} catch (listErr) {
			return { ok: false, message: `${message}; projects list: ${errorMessage(listErr)}` };
		}
	}
}
