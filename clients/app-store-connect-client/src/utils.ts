import { createRestClient, ProviderApiError, type RequestOptions, type RestClient } from "@theholocron/http-client";
import type { ErrorSink, Logger } from "@theholocron/observability/core";

import { createTokenSigner } from "./auth/token-signer.js";

export type { RestClient };

/** The address of the App Store Connect API. */
export const DEFAULT_BASE_URL = "https://api.appstoreconnect.apple.com";

/** Options for `createAppStoreConnectClient`. */
export interface AppStoreConnectClientOptions {
	/** The key's id, the ten characters shown next to it in App Store Connect. A team key. */
	keyId: string;
	/** The issuer id of the team, a UUID shown above the list of keys. */
	issuerId: string;
	/** The key's `.p8` file as text (PEM, PKCS#8). Never printed or logged by this client. */
	privateKey: string;
	/** Override base URL for testing. Defaults to https://api.appstoreconnect.apple.com. */
	baseUrl?: string;
	/** Override fetch for testing. Defaults to globalThis.fetch. */
	fetch?: typeof fetch;
	/** Cancels all requests, including retry waits and pagination, for a bounded operation. */
	signal?: AbortSignal;
	/** The clock in milliseconds since the epoch, for the token's times. Injectable for tests. Defaults to `Date.now`. */
	now?: () => number;
	/** Structured logger for request/response diagnostics. Defaults to a no-op. */
	logger?: Logger;
	/** Reports transport failures and unexpected 5xx. Defaults to a no-op. */
	errors?: ErrorSink;
}

/** What Apple writes in the body of a failed request: a list of errors, each with a `detail`. */
function appleDetails(body: unknown): string | undefined {
	if (typeof body !== "string") return undefined;
	try {
		const errors = (JSON.parse(body) as { errors?: { title?: unknown; detail?: unknown }[] }).errors;
		if (!Array.isArray(errors)) return undefined;
		const lines = errors
			.map((error) => (typeof error.detail === "string" ? error.detail : error.title))
			.filter((line): line is string => typeof line === "string" && line !== "");
		return lines.length > 0 ? lines.join("; ") : undefined;
	} catch {
		return undefined;
	}
}

/** Makes Apple's own explanation part of the error's message, so a failed call says why without a person reading `details`. */
function withAppleDetails(rest: RestClient, signal?: AbortSignal): RestClient {
	return {
		baseUrl: rest.baseUrl,
		async request<T>(path: string, opts?: RequestOptions): Promise<T> {
			try {
				const requestSignal = signal && opts?.signal ? AbortSignal.any([signal, opts.signal]) : signal;
				return await rest.request<T>(path, requestSignal ? { ...opts, signal: requestSignal } : opts);
			} catch (error) {
				if (!(error instanceof ProviderApiError)) throw error;
				const detail = appleDetails(error.details);
				if (detail === undefined) throw error;
				throw new ProviderApiError(`${error.message}: ${detail}`, error.status, error.details);
			}
		},
	};
}

/**
 * The REST client of the API: signs a token for the team's key and sends it with every request, a new one when the last
 * is about to end, so a long-lived client never sends one Apple would refuse.
 */
export function createAppStoreConnectRestClient(opts: AppStoreConnectClientOptions): RestClient {
	const signer = createTokenSigner({
		keyId: opts.keyId,
		issuerId: opts.issuerId,
		privateKey: opts.privateKey,
		...(opts.now ? { now: opts.now } : {}),
	});
	return withAppleDetails(
		createRestClient({
			baseUrl: opts.baseUrl ?? DEFAULT_BASE_URL,
			token: () => signer.token(),
			vendor: "App Store Connect",
			fetch: opts.fetch,
			logger: opts.logger,
			errors: opts.errors,
		}),
		opts.signal
	);
}
