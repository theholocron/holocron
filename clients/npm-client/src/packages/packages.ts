import { ProviderApiError } from "@theholocron/http-client";

import type { RestClient } from "../utils.js";

/** The part of a package document (the abbreviated form) that Holocron reads. */
interface NpmPackument {
	/** The tags the registry keeps, by name: `latest` is the version a plain install gets. */
	"dist-tags"?: Record<string, string>;
}

/** A package name as it goes in a path: a scoped `@scope/name` is `@scope%2Fname`, which the registry requires. Every `/` is encoded, not only the first (CodeQL js/incomplete-sanitization). */
function packagePath(name: string): string {
	return `/${name.replaceAll("/", "%2F")}`;
}

/** The `packages` group of the npm client. */
export function packages(rest: RestClient) {
	return {
		/**
		 * The latest version of a package: `GET /<name>`, read from `dist-tags.latest`. `undefined` when the registry has no
		 * such package (404) or the package has no `latest` tag. Any other failure rejects with a `ProviderApiError`.
		 *
		 * A 404 is also what npm answers for a private package the token cannot read, on purpose, so that a package's
		 * existence is not revealed: the two cannot be told apart from here. Every package this repository publishes is
		 * public, where a 404 does mean it is not on the registry.
		 */
		async latestVersion(name: string): Promise<string | undefined> {
			try {
				const found = await rest.request<NpmPackument>(packagePath(name));
				return found["dist-tags"]?.latest;
			} catch (err) {
				if (err instanceof ProviderApiError && err.status === 404) return undefined;
				throw err;
			}
		},
	};
}
