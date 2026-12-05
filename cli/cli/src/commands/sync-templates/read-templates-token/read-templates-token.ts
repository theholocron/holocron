import { errorMessage } from "@theholocron/misc-utils";

import type { ReadTemplatesTokenInput, ReadTemplatesTokenResult } from "./read-templates-token.type.js";

/** The variable the `ci` Environment holds the templates token under (`.holocron/repo.ts`, `tokens.mdx`). */
export const TEMPLATES_TOKEN = "HOLOCRON_TEMPLATES_TOKEN";

/**
 * The token `holocron sync templates` publishes with, read from the `ci` Environment of the vault, so a maintainer's
 * terminal needs no copy of it (the way `deploy <app> --env prod` reads `prod`). It reads nothing when a `--token` was
 * given, when the run is CI (the release workflow maps the secret onto the variables the plugin reads) or when the
 * process environment already holds it, and it never fails the command: a vault that is missing, not signed in or
 * without the entry gives a `note`, and the command goes on to the usual chain (flag, environment, keyring).
 *
 * @param input - Where the command ran, the tokens already given and what to read with.
 * @returns The token, or `{ note }` saying why none was read.
 */
export async function readTemplatesToken(input: ReadTemplatesTokenInput): Promise<ReadTemplatesTokenResult> {
	if (input.tokens.cliToken || Object.keys(input.tokens.cliTokens ?? {}).length > 0) return {};
	if (input.ci) return {};
	const fromEnv = input.env[TEMPLATES_TOKEN];
	if (fromEnv) return { token: fromEnv };
	try {
		const loader = input.makeLoader();
		await loader.load();
		const vault = loader.has("vault") ? loader.get("vault") : undefined;
		if (!vault?.readEnvironmentEntries) return { note: "no vault that can read the ci Environment is configured" };
		const environment = await input.resolveEnvironment("ci");
		const entries = await vault.readEnvironmentEntries(environment);
		const token = entries.find((entry) => entry.name === TEMPLATES_TOKEN)?.value;
		return token ? { token } : { note: `${environment} holds no ${TEMPLATES_TOKEN}` };
	} catch (err) {
		return { note: `could not read ${TEMPLATES_TOKEN} from the ci Environment: ${errorMessage(err)}` };
	}
}
