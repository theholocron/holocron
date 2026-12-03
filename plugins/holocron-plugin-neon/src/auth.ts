import {
	AuthError,
	createResolveToken,
	type PluginToken,
	type ResolveTokenInput,
	type TokenExpectation,
} from "@theholocron/cli";

export { AuthError };
export type { ResolveTokenInput };

/** Resolves the Neon API key from `--token`, `HOLOCRON_NEON_API_KEY`, `NEON_API_KEY` or the keyring entry for `neon`, and throws `AuthError` when none is set. */
export const resolveToken = createResolveToken({
	envName: "HOLOCRON_NEON_API_KEY",
	vendorEnvName: "NEON_API_KEY",
	keyringService: "neon",
	errorMessage:
		"no Neon API key found. Pass --token <KEY>, set HOLOCRON_NEON_API_KEY / NEON_API_KEY, " +
		"or run: holocron new token neon <KEY>",
});

/**
 * Where the Neon API key is held: a laptop (`local`, `dev`). A Neon key has no per-endpoint scope, so no permission is
 * declared; the key reaches everything the user does.
 */
const EXPECTED: TokenExpectation = { layers: ["local", "dev"] };

/** Every token this plugin takes, for `holocron doctor secrets --verify`, with the layers that hold it. */
export const tokens: PluginToken[] = [{ ...resolveToken.token, expect: EXPECTED }];
