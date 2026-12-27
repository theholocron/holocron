import { createRestClient, type RestClient } from "@theholocron/http-client";
import type { ErrorSink, Logger } from "@theholocron/observability/core";

export type { RestClient };

/** The path Better Auth serves its routes under unless the application sets another `basePath`. */
export const DEFAULT_BASE_PATH = "/api/auth";

/** Options for `createBetterAuthClient`. */
export interface BetterAuthClientOptions {
	/** An API key of an admin user, sent as `x-api-key`. Not the application's `BETTER_AUTH_SECRET`. */
	token: string;
	/** The application's own address, its `BETTER_AUTH_URL` (for example `https://app.example.com`). Better Auth is self-hosted, so there is no vendor address. */
	url: string;
	/** The path the application serves Better Auth under. Defaults to `/api/auth`. */
	basePath?: string;
	/** Override fetch for testing. Defaults to globalThis.fetch. */
	fetch?: typeof fetch;
	/** Structured logger for request/response diagnostics. Defaults to a no-op. */
	logger?: Logger;
	/** Reports transport failures and unexpected 5xx. Defaults to a no-op. */
	errors?: ErrorSink;
}

/** Joins the application's address and the base path, with exactly one slash between and none at the end. */
export function authBaseUrl(url: string, basePath: string = DEFAULT_BASE_PATH): string {
	const origin = trimSlashes(url);
	const path = trimSlashes(basePath);
	return path ? `${origin}/${path}` : origin;
}

/** Cuts slashes off both ends by index, so no regular expression runs on a caller's string. */
function trimSlashes(value: string): string {
	let from = 0;
	let to = value.length;
	while (from < to && value[from] === "/") from += 1;
	while (to > from && value[to - 1] === "/") to -= 1;
	return value.slice(from, to);
}

export function createBetterAuthRestClient(opts: BetterAuthClientOptions): RestClient {
	return createRestClient({
		baseUrl: authBaseUrl(opts.url, opts.basePath),
		token: opts.token,
		tokenScheme: "apikey",
		apiKeyHeader: "x-api-key",
		vendor: "Better Auth",
		fetch: opts.fetch,
		logger: opts.logger,
		errors: opts.errors,
	});
}
