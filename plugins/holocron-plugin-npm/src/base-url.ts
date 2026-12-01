/** The options that can point the plugin at another registry host. */
export interface BaseUrlOptions {
	/** A custom registry host, for tests. The token is only sent to it when `unsafeBaseUrl` is also set. */
	baseUrl?: string;
	/** Allows `baseUrl`. Off by default so a changed config cannot send the npm token to another host. */
	unsafeBaseUrl?: boolean;
}

/**
 * The registry host the token goes to: npm's own (`undefined`, which the client defaults) unless `baseUrl` is set, and
 * a `baseUrl` is refused without `unsafeBaseUrl`. A repository's config reaches the plugin as options, so without the
 * second switch a config change could send the Bearer token to any host, plain HTTP included.
 *
 * @throws When `baseUrl` is set and `unsafeBaseUrl` is not.
 */
export function registryBaseUrl(options: BaseUrlOptions): string | undefined {
	if (!options.baseUrl) return undefined;
	if (!options.unsafeBaseUrl) {
		throw new Error(
			"refusing to send the npm token to a custom `baseUrl`; remove it, or set `unsafeBaseUrl` for a test server"
		);
	}
	return options.baseUrl;
}
