import { type ErrorSink, type Logger, NoopErrorSink, NoopLogger } from "@theholocron/observability/core";

import { ProviderApiError } from "./errors.js";
import { notifyRetry } from "./retry-events.js";
import { isRead, transportCode, worthRetrying } from "./transport.js";

/** Settings for `createRestClient`. */
export interface RestClientConfig {
	/** Default base URL (e.g. "https://api.github.com"). */
	baseUrl: string;
	/**
	 * Auth token, or a function that returns it. A function is called once for each `request()`, before the first send, so a
	 * credential that changes while the client lives (a short-lived signed token that is renewed before it ends) is read
	 * fresh; a retry of the same request sends the same value. If it throws, the request is not sent and the error reaches
	 * the caller as it is.
	 */
	token: string | (() => string | Promise<string>);
	/**
	 * How the token is sent.
	 * - `"bearer"` (default): `Authorization: Bearer <token>`
	 * - `"basic"`: `Authorization: Basic <token>`
	 * - `"apikey"`: uses `apiKeyHeader` (e.g. `x-api-key`)
	 */
	tokenScheme?: "bearer" | "basic" | "apikey";
	/** Header name when `tokenScheme` is `"apikey"`. Defaults to `"x-api-key"`. */
	apiKeyHeader?: string;
	/**
	 * Static headers merged into every request. Applied after the auth header
	 * so they can override defaults (e.g. GitHub's `accept` override).
	 */
	extraHeaders?: Record<string, string>;
	/** Query params appended to every request URL (e.g. Vercel's `teamId`). */
	defaultQuery?: Record<string, string>;
	/** Vendor label used in error messages (e.g. `"GitHub"`). */
	vendor?: string;
	/** Override `fetch` for tests. Defaults to `globalThis.fetch`. */
	fetch?: typeof fetch;
	/**
	 * Structured logger for request/response diagnostics (`debug` level).
	 * Defaults to a no-op — the seam, not a runtime. Bring your own
	 * `@theholocron/observability` `Logger` (or any structurally-compatible
	 * one) to see it.
	 */
	logger?: Logger;
	/**
	 * Reports transport failures (network errors, `status: 0`) and unexpected
	 * 5xx responses. 4xx is left unreported — those are typically expected /
	 * handled by the caller (a 404 from a "does this exist" check, etc.).
	 * Defaults to a no-op.
	 */
	errors?: ErrorSink;
	/**
	 * How many times to send a request again after a transport failure that is safe to repeat (see `worthRetrying`):
	 * the connection never opened, or a read was dropped. An HTTP error status is retried only when it is listed in
	 * `retryStatuses`. Defaults to 2; 0 turns it off.
	 */
	retries?: number;
	/** Milliseconds before the first retry; each later one waits three times as long. Defaults to 300. */
	retryDelayMs?: number;
	/**
	 * HTTP statuses (for example `[500, 502, 503, 504]`) that are worth asking for again, using the same `retries`
	 * and `retryDelayMs`. Only a read (GET or HEAD) is repeated; a write is never sent again on a status, because the
	 * server may have applied it. Defaults to none, so a client that does not ask behaves as before.
	 */
	retryStatuses?: readonly number[];
}

/** Options for one `RestClient.request` call. */
export interface RequestOptions {
	/** The HTTP method. Defaults to `"GET"`. */
	method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
	/** The request body; sent as JSON with a `content-type` header. Left out or `undefined`, no body is sent. */
	body?: unknown;
	/** Per-request query params, merged after `defaultQuery`. */
	query?: Record<string, string>;
	/** Return `undefined` without parsing even on a 200 response. */
	expectNoContent?: boolean;
	/**
	 * Called with the response headers of a successful (2xx) response, before the body is read. For a value the
	 * vendor returns in a header rather than the body (GitHub's token expiry). A failed response throws as before
	 * and does not call it.
	 */
	onResponse?: (headers: Headers) => void;
	/**
	 * Cancels the request. It is handed to `fetch`, so aborting while the request is in flight rejects it. An abort
	 * is the caller's choice, not a transport failure: it is never sent again, not reported to the error sink, and
	 * the signal's own rejection (a `DOMException` named `AbortError`, or the `reason` given to `abort()`) is thrown
	 * as it is rather than wrapped in a `ProviderApiError`. An abort during the wait before a retry stops it too.
	 */
	signal?: AbortSignal;
}

/** A JSON REST client bound to one vendor's base URL and credentials. */
export interface RestClient {
	/** The base URL with any trailing slashes removed. */
	readonly baseUrl: string;
	/** Sends a request to `path` and resolves with the parsed JSON body, or `undefined` for an empty or 204 response; rejects with a `ProviderApiError`. */
	request<T>(path: string, opts?: RequestOptions): Promise<T>;
}

/** The text of a response, or nothing when it cannot be read: an error body is a courtesy, not a reason to fail. */
const readBody = (res: Response): Promise<string> => res.text().catch(() => "");

/** Response headers that name the request on the vendor's side, the first one present is quoted in an error. */
const REQUEST_ID_HEADERS = ["cf-ray", "x-request-id"];

/**
 * What to add to the message of an error that came after the request was sent again: how many sends it took, and the
 * vendor's id for the last one, so a failure that kept happening can be told apart from a misconfiguration and be
 * reported to the vendor. Nothing for a request that was only sent once.
 */
function retriedNote(res: Response, attempt: number): string {
	if (attempt === 0) return "";
	const header = REQUEST_ID_HEADERS.find((name) => res.headers.has(name));
	return ` (after ${attempt + 1} attempts${header ? `; ${header}: ${res.headers.get(header)}` : ""})`;
}

/** Creates a `RestClient` that sends the configured auth header and retries safe transport failures. */
export function createRestClient(config: RestClientConfig): RestClient {
	const fetchImpl = config.fetch ?? globalThis.fetch;
	const vendor = config.vendor ?? "";
	const logger = config.logger ?? new NoopLogger();
	const errors = config.errors ?? new NoopErrorSink();
	const maxRetries = config.retries ?? 2;
	const retryDelay = config.retryDelayMs ?? 300;
	const retryStatuses = new Set(config.retryStatuses ?? []);

	// Manual trailing-slash trim — CodeQL flags regex on library input as
	// polynomial ReDoS. O(n) loop, no backtracking risk.
	let baseUrl = config.baseUrl;
	while (baseUrl.endsWith("/")) baseUrl = baseUrl.slice(0, -1);

	const staticHeaders: Record<string, string> = {
		accept: "application/json",
	};

	/** The header the token goes in, by scheme, as a name and a value. */
	const authEntry = (token: string): [string, string] =>
		config.tokenScheme === "apikey"
			? [config.apiKeyHeader ?? "x-api-key", token]
			: config.tokenScheme === "basic"
				? ["authorization", `Basic ${token}`]
				: ["authorization", `Bearer ${token}`];

	// A token function is called for each request; a fixed token is set once.
	const tokenFn = typeof config.token === "function" ? config.token : undefined;
	if (typeof config.token === "string") {
		const [name, value] = authEntry(config.token);
		staticHeaders[name] = value;
	}

	// extraHeaders applied last so callers can override defaults (e.g. accept).
	Object.assign(staticHeaders, config.extraHeaders);

	return {
		baseUrl,

		async request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
			const url = new URL(`${baseUrl}${path.startsWith("/") ? path : "/" + path}`);
			for (const [k, v] of Object.entries(config.defaultQuery ?? {})) url.searchParams.set(k, v);
			for (const [k, v] of Object.entries(opts.query ?? {})) url.searchParams.set(k, v);

			const headers = { ...staticHeaders };
			if (tokenFn) {
				const [name, value] = authEntry(await tokenFn());
				headers[name] = value;
				// extraHeaders stay last, as they do for a fixed token.
				Object.assign(headers, config.extraHeaders);
			}
			const init: RequestInit = { method: opts.method ?? "GET", headers };
			const { signal } = opts;
			if (signal) init.signal = signal;
			if (opts.body !== undefined) {
				headers["content-type"] = "application/json";
				init.body = JSON.stringify(opts.body);
			}

			const tag = vendor ? `${vendor} ${init.method} ${path}` : `${init.method} ${path}`;
			logger.debug({ vendor, method: init.method, path }, "request");

			// Waits, and tells the listeners, before send number `attempt + 2`.
			const pause = async (attempt: number, code: string): Promise<void> => {
				logger.debug({ vendor, method: init.method, path, code, attempt: attempt + 1 }, "retrying");
				const delayMs = retryDelay * 3 ** attempt;
				notifyRetry({
					...(vendor ? { vendor } : {}),
					method: init.method!,
					path,
					code,
					attempt: attempt + 2,
					of: maxRetries + 1,
					delayMs,
				});
				signal?.throwIfAborted();
				// An abort ends the wait early; the next line then throws its reason.
				await new Promise<void>((resolve) => {
					const timer = setTimeout(done, delayMs);
					function done() {
						clearTimeout(timer);
						signal?.removeEventListener("abort", done);
						resolve();
					}
					signal?.addEventListener("abort", done, { once: true });
				});
				signal?.throwIfAborted();
			};

			let res: Response;
			let attempt = 0;
			for (; ; attempt++) {
				// Aborted before the send, or during the wait before this one: nothing goes out.
				signal?.throwIfAborted();
				try {
					res = await fetchImpl(url.toString(), init);
				} catch (err) {
					// An abort is the caller's choice, not a failure to report or repeat.
					if (signal?.aborted) throw err;
					const code = transportCode(err);
					if (attempt < maxRetries && worthRetrying(code, init.method!)) {
						await pause(attempt, code!);
						continue;
					}
					const detail = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
					const apiErr = new ProviderApiError(
						`${tag} failed: ${detail}${code ? ` (${code})` : ""}`,
						0,
						undefined
					);
					errors.captureException(apiErr);
					throw apiErr;
				}
				// A status the client was told to retry, on a read only: a write may have been applied already.
				if (!res.ok && attempt < maxRetries && retryStatuses.has(res.status) && isRead(init.method!)) {
					await readBody(res); // let go of the connection
					await pause(attempt, `HTTP ${res.status}`);
					continue;
				}
				break;
			}

			if (!res.ok) {
				const body = await readBody(res);
				const apiErr = new ProviderApiError(
					`${tag} → ${res.status}${retriedNote(res, attempt)}`,
					res.status,
					body
				);
				// 4xx is typically expected/handled by the caller (a 404 from an
				// "does this exist" check, etc.) — only 5xx is genuinely unexpected.
				if (res.status >= 500) errors.captureException(apiErr);
				throw apiErr;
			}
			logger.debug({ vendor, method: init.method, path, status: res.status }, "response");
			opts.onResponse?.(res.headers);

			if (opts.expectNoContent || res.status === 204) return undefined as T;
			const text = await res.text();
			if (!text) return undefined as T;
			return JSON.parse(text) as T;
		},
	};
}
