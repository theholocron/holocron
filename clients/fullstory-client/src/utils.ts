import { createRestClient, type RestClient } from "@theholocron/http-client";
import type { ErrorSink, Logger } from "@theholocron/observability/core";

export type { RestClient };

/** Options for `createFullStoryClient`. */
export interface FullStoryClientOptions {
	/** FullStory API key, sent as `Authorization: Basic <key>`. Create one under Settings, API keys. */
	apiKey: string;
	/**
	 * Override the API root. Defaults to `https://api.fullstory.com`, which FullStory routes to the data center the key
	 * belongs to (the key's prefix names it, for example `eu1.`), so no region option is needed.
	 */
	baseUrl?: string;
	/** Override fetch for testing. Defaults to globalThis.fetch. */
	fetch?: typeof fetch;
	/** Structured logger for request/response diagnostics. Defaults to a no-op. */
	logger?: Logger;
	/** Reports transport failures and unexpected 5xx. Defaults to a no-op. */
	errors?: ErrorSink;
}

/** The API root `createFullStoryClient` uses when `baseUrl` is not set. */
export const FULLSTORY_API_URL = "https://api.fullstory.com";

/** Builds the REST client behind `createFullStoryClient`: the API key goes out as `Authorization: Basic <key>`. */
export function createFullStoryRestClient(opts: FullStoryClientOptions): RestClient {
	return createRestClient({
		baseUrl: opts.baseUrl ?? FULLSTORY_API_URL,
		token: opts.apiKey,
		tokenScheme: "basic",
		vendor: "FullStory",
		fetch: opts.fetch,
		logger: opts.logger,
		errors: opts.errors,
	});
}

/** Drops the keys that are undefined and turns the rest into the strings a query holds. */
export function toQuery(values: object): Record<string, string> {
	const query: Record<string, string> = {};
	for (const [key, value] of Object.entries(values)) {
		if (value !== undefined) query[key] = String(value);
	}
	return query;
}
