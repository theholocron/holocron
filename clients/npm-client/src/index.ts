import { packages } from "./packages/packages.js";
import { createNpmRestClient, type NpmClientOptions } from "./utils.js";
import { whoami } from "./whoami/whoami.js";

export type { NpmClientOptions } from "./utils.js";
export type { NpmWhoami } from "./whoami/whoami.js";

/** The `Accept` header that asks the registry for a package's abbreviated document (its `dist-tags` and versions). */
const ABBREVIATED = "application/vnd.npm.install-v1+json";

/**
 * Creates an npm registry client: `whoami()` and the `packages` group. Two REST clients share the options, because the
 * package document is asked for with its own `Accept` header and `whoami` with the default one.
 */
export function createNpmClient(opts: NpmClientOptions) {
	return {
		whoami: whoami(createNpmRestClient(opts)),
		packages: packages(createNpmRestClient(opts, ABBREVIATED)),
	};
}

/** The client `createNpmClient` returns. */
export type NpmClient = ReturnType<typeof createNpmClient>;
