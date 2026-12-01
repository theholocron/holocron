/**
 * `registry` capability for npm.
 *
 * `whoami()` is `GET /-/whoami` and `latestVersion()` reads `dist-tags.latest` of `GET /<name>`; both pass the client's
 * answer on and let a refusal or a network failure throw, so a caller (the `token` probe, `verifyToken`) decides what a
 * 401 means. npm tells a token neither its age nor its permissions, so there is nothing else to ask.
 */

import type { Registry } from "@theholocron/cli";

import type { NpmClient } from "../rest.js";

/** The `registry` capability for npm. */
export class NpmRegistry implements Registry {
	/** The capability key, always `registry`. */
	readonly key = "registry" as const;
	/** The provider name, `npm`. */
	readonly providerName = "npm";

	/** `client` is a thunk, so the token is resolved on first use and a plugin load never needs one. */
	constructor(private readonly client: () => NpmClient) {}

	async whoami(): Promise<{ username: string }> {
		const { username } = await this.client().whoami();
		return { username };
	}

	latestVersion(name: string): Promise<string | undefined> {
		return this.client().packages.latestVersion(name);
	}
}
