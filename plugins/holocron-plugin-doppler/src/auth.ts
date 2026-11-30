import {
	AuthError,
	createFeatureResolver,
	createResolveToken,
	type PluginToken,
	type ResolveTokenInput,
} from "@theholocron/cli";

import { SERVICE_EXPECTED } from "./expectations.js";

export { AuthError };
export type { ResolveTokenInput };

/** Resolves the Doppler token from `--token`, `HOLOCRON_DOPPLER_TOKEN`, `DOPPLER_TOKEN` or the keyring entry for `doppler`, and throws `AuthError` when none is set. */
export const resolveToken = createResolveToken({
	envName: "HOLOCRON_DOPPLER_TOKEN",
	vendorEnvName: "DOPPLER_TOKEN",
	keyringService: "doppler",
	errorMessage:
		"no Doppler token found. Pass --token <TOKEN>, set HOLOCRON_DOPPLER_TOKEN / DOPPLER_TOKEN, " +
		"or run: holocron new token doppler $(doppler configure get token --plain)",
});

/**
 * Resolves the Doppler **service token** that CI and a deployment read their secrets with, from
 * `HOLOCRON_DOPPLER_SERVICE_TOKEN`, the `credentials` providers or the keyring entry `doppler.service`. It is what
 * `holocron provider doppler token` makes; the personal token above is what makes it.
 */
export const resolveServiceToken = createFeatureResolver({
	envName: "HOLOCRON_DOPPLER_SERVICE_TOKEN",
	keyringKey: "doppler.service",
	vendor: "Doppler service",
});

/** Every token this plugin takes, for `holocron doctor secrets --verify`. */
export const tokens: PluginToken[] = [
	resolveToken.token,
	{ ...resolveServiceToken.token, optional: true, expect: SERVICE_EXPECTED },
];
