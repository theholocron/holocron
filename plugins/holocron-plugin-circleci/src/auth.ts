import { AuthError, createResolveToken, type PluginToken, type ResolveTokenInput } from "@theholocron/cli";

import { EXPECTED } from "./expectations.js";

export { AuthError };
export type { ResolveTokenInput };

/**
 * Resolves the CircleCI personal API token from `--token circleci=<TOKEN>`, `HOLOCRON_CIRCLECI_TOKEN`, `CIRCLECI_TOKEN` (what CircleCI's
 * own tooling reads) or the keyring entry `circleci`, and throws an `AuthError` naming them when none is set.
 */
export const resolveToken = createResolveToken({
	envName: "HOLOCRON_CIRCLECI_TOKEN",
	vendorEnvName: "CIRCLECI_TOKEN",
	keyringService: "circleci",
	errorMessage:
		"no CircleCI token found. Pass --token circleci=<TOKEN>, set HOLOCRON_CIRCLECI_TOKEN / CIRCLECI_TOKEN, " +
		"or run: holocron new token circleci <TOKEN>",
});

/**
 * Every token this plugin takes, for `holocron doctor tokens`. It is `optional`: only a person who cuts a repo over
 * to CircleCI needs it, so a repo that never does is not told it is missing.
 */
export const tokens: PluginToken[] = [{ ...resolveToken.token, optional: true, expect: EXPECTED }];
