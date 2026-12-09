import { createRestClient, type RestClient } from "@theholocron/http-client";
import type { ErrorSink, Logger } from "@theholocron/observability/core";

export type { RestClient };

/** Options for `createCircleciClient`. */
export interface CircleciClientOptions {
	/** A CircleCI personal API token, sent in the `Circle-Token` header. */
	token: string;
	/** Override base URL for testing. Defaults to https://circleci.com/api/v2. */
	baseUrl?: string;
	/** Override fetch for testing. Defaults to globalThis.fetch. */
	fetch?: typeof fetch;
	/** Structured logger for request/response diagnostics. Defaults to a no-op. */
	logger?: Logger;
	/** Reports transport failures and unexpected 5xx. Defaults to a no-op. */
	errors?: ErrorSink;
}

/** Builds the REST client every CircleCI group shares: the token goes in the `Circle-Token` header. */
export function createCircleciRestClient(opts: CircleciClientOptions): RestClient {
	return createRestClient({
		baseUrl: opts.baseUrl ?? "https://circleci.com/api/v2",
		token: opts.token,
		tokenScheme: "apikey",
		apiKeyHeader: "Circle-Token",
		vendor: "CircleCI",
		fetch: opts.fetch,
		logger: opts.logger,
		errors: opts.errors,
	});
}
