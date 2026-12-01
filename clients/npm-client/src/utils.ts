import { createRestClient, type RestClient } from "@theholocron/http-client";
import type { ErrorSink, Logger } from "@theholocron/observability/core";

export type { RestClient };

/** Options for `createNpmClient`. */
export interface NpmClientOptions {
	/** An npm access token, sent as a bearer token. */
	token: string;
	/** Override base URL for testing. Defaults to https://registry.npmjs.org. */
	baseUrl?: string;
	/** Override fetch for testing. Defaults to globalThis.fetch. */
	fetch?: typeof fetch;
	/** Structured logger for request/response diagnostics. Defaults to a no-op. */
	logger?: Logger;
	/** Reports transport failures and unexpected 5xx. Defaults to a no-op. */
	errors?: ErrorSink;
}

/**
 * Builds a REST client for the npm registry. `accept` replaces the default `application/json`: the package document is
 * asked for in its abbreviated form, which carries the `dist-tags` and none of a package's full history.
 */
export function createNpmRestClient(opts: NpmClientOptions, accept?: string): RestClient {
	return createRestClient({
		baseUrl: opts.baseUrl ?? "https://registry.npmjs.org",
		token: opts.token,
		vendor: "npm",
		...(accept ? { extraHeaders: { accept } } : {}),
		fetch: opts.fetch,
		logger: opts.logger,
		errors: opts.errors,
	});
}
