/**
 * `verifyToken`: the plugin-level export `holocron new token` and `holocron provider circleci whoami` call. It reads
 * `GET /me`, which answers for any valid personal token whatever the project, so it needs no repository.
 */

import type { VerifyTokenResult } from "@theholocron/cli";
import { errorMessage } from "@theholocron/misc-utils";

import { createCircleciClient } from "./rest.js";

/** Options for {@link verifyToken}. */
export interface VerifyTokenOptions {
	/** Override base URL for tests. */
	baseUrl?: string;
	/** Override `fetch` for tests. */
	fetch?: typeof fetch;
}

/** Checks a CircleCI token by reading the user it belongs to; resolves to the login, or the failure message. */
export async function verifyToken(token: string, opts: VerifyTokenOptions = {}): Promise<VerifyTokenResult> {
	const client = createCircleciClient({ token, baseUrl: opts.baseUrl, fetch: opts.fetch });
	try {
		const user = await client.me.get();
		return { ok: true, subject: user.name ? `${user.login} (${user.name})` : user.login };
	} catch (err) {
		return { ok: false, message: errorMessage(err) };
	}
}
