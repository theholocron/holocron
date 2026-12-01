import { createRestClient, type RestClient } from "@theholocron/http-client";
import type { ErrorSink, Logger } from "@theholocron/observability/core";

export type { RestClient };

/** How long one registry request may take before it is abandoned, when `timeoutMs` is not given. */
export const DEFAULT_TIMEOUT_MS = 15_000;

/** Options for `createNpmClient`. */
export interface NpmClientOptions {
	/** An npm access token, sent as a bearer token. */
	token: string;
	/** Override base URL for testing. Defaults to https://registry.npmjs.org. */
	baseUrl?: string;
	/** Override fetch for testing. Defaults to globalThis.fetch. */
	fetch?: typeof fetch;
	/** How long one request may take before it is abandoned, in milliseconds. Defaults to 15,000. */
	timeoutMs?: number;
	/** Structured logger for request/response diagnostics. Defaults to a no-op. */
	logger?: Logger;
	/** Reports transport failures and unexpected 5xx. Defaults to a no-op. */
	errors?: ErrorSink;
}

/**
 * A `fetch` that gives up after `timeoutMs`: a registry connection that stays open and says nothing would otherwise make
 * a probe or `doctor tokens` wait forever. The REST client passes no signal of its own, so this one is the only one.
 */
function withTimeout(base: typeof fetch, timeoutMs: number): typeof fetch {
	return (input, init) => base(input, { ...init, signal: AbortSignal.timeout(timeoutMs) });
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
		fetch: withTimeout(opts.fetch ?? globalThis.fetch, opts.timeoutMs ?? DEFAULT_TIMEOUT_MS),
		logger: opts.logger,
		errors: opts.errors,
	});
}
