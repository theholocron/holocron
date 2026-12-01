import { AuthError, createResolveToken, type PluginToken, type ResolveTokenInput } from "@theholocron/cli";

import { EXPECTED } from "./probes/token/expectations.js";

export { AuthError };
export type { ResolveTokenInput };

/**
 * Resolves the npm token from `--token`, `HOLOCRON_NPM_TOKEN`, `NPM_TOKEN` (what `npm` itself reads), the `credentials`
 * providers' variables or the keyring entry `npm.stage`, and throws an `AuthError` when none is set. It is the
 * stage-only granular token `publish package --initial` stages with, not a token that can publish.
 */
export const resolveToken = createResolveToken({
	envName: "HOLOCRON_NPM_TOKEN",
	vendorEnvName: "NPM_TOKEN",
	keyringService: "npm.stage",
	errorMessage:
		"no npm token found. Pass --token <TOKEN>, set HOLOCRON_NPM_TOKEN / NPM_TOKEN, " +
		"or run: holocron new token npm.stage <TOKEN>",
});

/**
 * Every token this plugin takes, for `holocron doctor tokens`, with the layers that hold it: the `agent` layer only.
 * `page` is where a person makes it (npm has no API for it).
 */
export const tokens: PluginToken[] = [
	{ ...resolveToken.token, page: "https://www.npmjs.com/settings/~/tokens", expect: EXPECTED },
];
