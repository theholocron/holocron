import {
	AuthError,
	createResolveToken,
	type PluginToken,
	type ResolveTokenInput,
	resolveValue,
} from "@theholocron/cli";

export { AuthError };
export type { ResolveTokenInput };

/**
 * Resolves the admin API key from `--token`, `HOLOCRON_BETTER_AUTH_API_KEY`, `BETTER_AUTH_API_KEY` or the keyring
 * entry for `better-auth`, and throws `AuthError` when none is set.
 *
 * `BETTER_AUTH_SECRET` is deliberately not read: it signs the application's sessions and cookies and is not a
 * credential the API accepts, so sending it to a server would hand over the signing secret (spec
 * `tech-better-auth-provider`).
 */
export const resolveToken = createResolveToken({
	envName: "HOLOCRON_BETTER_AUTH_API_KEY",
	vendorEnvName: "BETTER_AUTH_API_KEY",
	keyringService: "better-auth",
	errorMessage:
		"no Better Auth API key found. Pass --token <KEY>, set HOLOCRON_BETTER_AUTH_API_KEY / BETTER_AUTH_API_KEY, " +
		"or run: holocron new token better-auth <KEY>",
});

/** Every token this plugin takes, for `holocron doctor secrets --verify`. */
export const tokens: PluginToken[] = [resolveToken.token];

/** The inputs that decide which application the plugin talks to. */
export interface ResolveUrlInput {
	/** The application's address (its `BETTER_AUTH_URL`); wins over the environment. */
	baseUrl?: string;
	/** The environment to read, for tests. Defaults to `process.env`. */
	env?: Record<string, string | undefined>;
}

/** The application's address from the `baseUrl` option, `HOLOCRON_BETTER_AUTH_URL` or `BETTER_AUTH_URL`; `undefined` when none is set. */
export function findBaseUrl(input: ResolveUrlInput = {}): string | undefined {
	return input.baseUrl ?? resolveValue(["BETTER_AUTH_URL"], input.env, { prefix: "HOLOCRON" });
}

/** Like {@link findBaseUrl}, and throws `AuthError` naming the variables when none is set: Better Auth is self-hosted, so there is no default address. */
export function resolveBaseUrl(input: ResolveUrlInput = {}): string {
	const url = findBaseUrl(input);
	if (!url) {
		throw new AuthError(
			"no Better Auth address found. Set the baseUrl option, HOLOCRON_BETTER_AUTH_URL or BETTER_AUTH_URL " +
				"to the application's own address (for example https://app.example.com)"
		);
	}
	return url;
}
