import { AuthError, createResolveToken, type PluginToken, type ResolveTokenInput } from "@theholocron/cli";

export { AuthError };
export type { ResolveTokenInput };

/** Resolves the FullStory API key from `--token`, `HOLOCRON_FULLSTORY_TOKEN`, `FULLSTORY_API_KEY` or the keyring, and throws an `AuthError` when none is set. */
export const resolveToken = createResolveToken({
	envName: "HOLOCRON_FULLSTORY_TOKEN",
	vendorEnvName: "FULLSTORY_API_KEY",
	keyringService: "fullstory",
	errorMessage:
		"no FullStory API key found. Pass --token <KEY>, set HOLOCRON_FULLSTORY_TOKEN / FULLSTORY_API_KEY, " +
		"or run: holocron new token fullstory <KEY>",
});

/** Every token this plugin takes, for `holocron doctor secrets --verify`. */
export const tokens: PluginToken[] = [resolveToken.token];
