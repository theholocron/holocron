import { resolveValue } from "@theholocron/cli";
import { PREFIX } from "@theholocron/env-utils/lookup";

import type { AscContext, AscCredentials } from "./context.js";
import { normalizePrivateKey } from "./private-key.js";

/** The names of the three values a team key is made of, as `HOLOCRON_<NAME>` (the bare name is read too). */
export const KEY_NAMES = {
	/** The key's id. */
	keyId: "APP_STORE_CONNECT_KEY_ID",
	/** The team's issuer id. */
	issuerId: "APP_STORE_CONNECT_ISSUER_ID",
	/** The `.p8` file's text. */
	privateKey: "APP_STORE_CONNECT_PRIVATE_KEY",
} as const;

/**
 * Finds the team's App Store Connect key: the environment, then the variables the `credentials` providers returned (a
 * vault Environment), as every other value does. It is asked for only by the commands that talk to App Store Connect
 * (`deploy`, the App Store Connect rows of `doctor native`, and the read-only `probe apple testflight-preflight`).
 * The plugin loads, and `run`, `install` and `open` work, with none of it set.
 * When something is missing the answer names the variables, never a value.
 *
 * @param env - The environment to read; the process environment when left out.
 */
export function resolveCredentials(env?: Record<string, string | undefined>): ReturnType<AscContext["credentials"]> {
	const found = {
		keyId: resolveValue([KEY_NAMES.keyId], env, { prefix: PREFIX }),
		issuerId: resolveValue([KEY_NAMES.issuerId], env, { prefix: PREFIX }),
		privateKey: resolveValue([KEY_NAMES.privateKey], env, { prefix: PREFIX }),
	};
	const missing = (Object.keys(KEY_NAMES) as (keyof typeof KEY_NAMES)[])
		.filter((field) => found[field] === undefined)
		.map((field) => `${PREFIX}_${KEY_NAMES[field]}`);
	if (missing.length > 0) return { ok: false, missing };
	const credentials = found as AscCredentials;
	return { ok: true, credentials: { ...credentials, privateKey: normalizePrivateKey(credentials.privateKey) } };
}
