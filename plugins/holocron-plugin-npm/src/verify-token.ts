/**
 * `verifyToken` — plugin-level export used by `holocron new token` and `holocron doctor secrets --verify`. Asks the
 * registry who the token is (`GET /-/whoami`) and translates the answer into the normalized `VerifyTokenResult`.
 */

import type { VerifyTokenResult } from "@theholocron/cli";
import { errorMessage } from "@theholocron/misc-utils";

import { createNpmClient } from "./rest.js";

/** What `verifyToken()` needs besides the token: the test overrides of the client. */
export interface VerifyTokenOptions {
	/** Override base URL for tests. */
	baseUrl?: string;
	/** Override `fetch` for tests. */
	fetch?: typeof fetch;
}

/** Checks an npm token with `whoami`; the success subject is `user <name>`, the failure carries the error message. */
export async function verifyToken(token: string, opts: VerifyTokenOptions = {}): Promise<VerifyTokenResult> {
	try {
		const { username } = await createNpmClient({ token, baseUrl: opts.baseUrl, fetch: opts.fetch }).whoami();
		return { ok: true, subject: `user ${username}` };
	} catch (err) {
		return { ok: false, message: errorMessage(err) };
	}
}
