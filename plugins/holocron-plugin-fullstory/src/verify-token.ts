import type { VerifyTokenResult } from "@theholocron/cli";
import { createFullStoryClient } from "@theholocron/fullstory-client";
import { errorMessage } from "@theholocron/misc-utils";

import { orgLabel } from "./data-center.js";

/** The test overrides `verifyToken` takes. */
export interface VerifyTokenOptions {
	/** Override the API root. */
	baseUrl?: string;
	/** Override `fetch`. */
	fetch?: typeof fetch;
}

/** Checks a FullStory API key by reading the organization's quotas; the success subject is the org label and the sessions used, the failure carries the error message. */
export async function verifyToken(token: string, opts: VerifyTokenOptions = {}): Promise<VerifyTokenResult> {
	const client = createFullStoryClient({ apiKey: token, baseUrl: opts.baseUrl, fetch: opts.fetch });
	try {
		const { session_quota } = await client.organization.quotas();
		return { ok: true, subject: `${orgLabel(token)}, sessions ${session_quota.usage} of ${session_quota.limit}` };
	} catch (err) {
		return { ok: false, message: errorMessage(err) };
	}
}
