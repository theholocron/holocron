import { PREFIX } from "@theholocron/env-utils/lookup";
import { resolveValue } from "@theholocron/kyber/secrets";
import { errorMessage } from "@theholocron/misc-utils";

import type { ReadTemplatesTokenInput, ReadTemplatesTokenResult } from "./read-templates-token.type.js";

/** The variable a maintainer's Environment holds the templates token under (`tokens.mdx`). */
export const TEMPLATES_TOKEN = "TEMPLATES_TOKEN";

/**
 * The token `holocron sync templates` publishes with, found the way every other value is: the process environment, the
 * repository's `.env`, then the Environments this machine reads (`- local`, then `- dev`), as
 * `HOLOCRON_TEMPLATES_TOKEN`. So a maintainer's terminal needs no copy of it. It looks for nothing when a `--token` was
 * given or the run is CI (the release workflow maps the secret itself), and it never fails the command: a load that
 * throws gives a `note`, and the command goes on to the usual chain.
 *
 * @param input - The tokens already given, the environment and how to load the credentials.
 * @returns The token, or `{ note }` saying why none was found.
 */
export async function readTemplatesToken(input: ReadTemplatesTokenInput): Promise<ReadTemplatesTokenResult> {
	if (input.tokens.cliToken || Object.keys(input.tokens.cliTokens ?? {}).length > 0) return {};
	if (input.ci) return {};
	const loader = input.makeLoader();
	try {
		await loader.load();
	} catch (err) {
		return { note: `could not load this machine's credentials: ${errorMessage(err)}` };
	}
	const token = resolveValue([TEMPLATES_TOKEN], input.env, { prefix: PREFIX });
	if (token) return { token };
	// The lookup above is what runs a deferred read of an Environment, so a failure of it is recorded only now.
	const failed = loader.loadFailures().map((f) => `${f.provider}: ${errorMessage(f.error)}`);
	const why = failed.length > 0 ? ` (${failed.join("; ")})` : "";
	return { note: `no HOLOCRON_TEMPLATES_TOKEN in the environment, .env or the local/dev Environment${why}` };
}
