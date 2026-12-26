import { describe, expect, it, vi } from "vitest";

import { ProviderApiError } from "./errors.js";
import { createRestClient } from "./rest-client.js";
import { onRetry, type RetryEvent } from "./retry-events.js";

function stubFetch(
	responses: Array<{ status?: number; body?: unknown; text?: string; headers?: Record<string, string> }>
) {
	const calls: Array<{
		url: string;
		method: string;
		headers: Record<string, string>;
		body: unknown;
	}> = [];
	let i = 0;
	const mock = vi.fn(async (input: string | URL, init?: RequestInit) => {
		const url = typeof input === "string" ? input : input.toString();
		const body = typeof init?.body === "string" ? JSON.parse(init.body) : (init?.body ?? null);
		calls.push({
			url,
			method: (init?.method ?? "GET").toUpperCase(),
			headers: (init?.headers as Record<string, string>) ?? {},
			body,
		});
		const next = responses[i++] ?? { status: 200, body: {} };
		const status = next.status ?? 200;
		if (status === 204) return new Response(null, { status, headers: next.headers });
		const text = next.text ?? JSON.stringify(next.body ?? {});
		return new Response(text, { status, headers: next.headers });
	});
	return { fetch: mock as unknown as typeof fetch, calls };
}

const TOKEN = "test-token";

describe("createRestClient — onResponse", () => {
	const config = (fetch: typeof globalThis.fetch) => ({ baseUrl: "https://api.example.com", token: TOKEN, fetch });

	it("hands the headers of a successful response to onResponse", async () => {
		const { fetch } = stubFetch([{ body: { a: 1 }, headers: { "x-thing": "yes" } }]);
		const seen: Array<string | null> = [];
		const body = await createRestClient(config(fetch)).request("/x", {
			onResponse: (headers) => seen.push(headers.get("x-thing")),
		});
		expect(body).toEqual({ a: 1 });
		expect(seen).toEqual(["yes"]);
	});

	it("does not call onResponse for a failed response", async () => {
		const { fetch } = stubFetch([{ status: 401, body: {} }]);
		const seen: unknown[] = [];
		const err = await createRestClient(config(fetch))
			.request("/x", { onResponse: (headers) => seen.push(headers) })
			.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect(seen).toEqual([]);
	});
});

describe("createRestClient — bearer auth", () => {
	it("sends Authorization: Bearer header", async () => {
		const { fetch, calls } = stubFetch([{ body: {} }]);
		await createRestClient({
			baseUrl: "https://api.example.com",
			token: TOKEN,
			fetch,
		}).request("/ping");
		expect(calls[0]?.headers.authorization).toBe(`Bearer ${TOKEN}`);
	});

	it("sets accept: application/json by default", async () => {
		const { fetch, calls } = stubFetch([{ body: {} }]);
		await createRestClient({
			baseUrl: "https://api.example.com",
			token: TOKEN,
			fetch,
		}).request("/ping");
		expect(calls[0]?.headers.accept).toBe("application/json");
	});
});

describe("createRestClient — apikey tokenScheme", () => {
	it("sends token in custom header instead of Authorization", async () => {
		const { fetch, calls } = stubFetch([{ body: {} }]);
		await createRestClient({
			baseUrl: "https://api.example.com",
			token: TOKEN,
			tokenScheme: "apikey",
			apiKeyHeader: "x-api-key",
			fetch,
		}).request("/ping");
		expect(calls[0]?.headers["x-api-key"]).toBe(TOKEN);
		expect(calls[0]?.headers.authorization).toBeUndefined();
	});
});

describe("createRestClient — basic tokenScheme", () => {
	it("sends token as Authorization: Basic", async () => {
		const { fetch, calls } = stubFetch([{ body: {} }]);
		await createRestClient({
			baseUrl: "https://api.example.com",
			token: "dXNlcjpwYXNz",
			tokenScheme: "basic",
			fetch,
		}).request("/ping");
		expect(calls[0]?.headers.authorization).toBe("Basic dXNlcjpwYXNz");
	});
});

describe("createRestClient — extraHeaders", () => {
	it("can override default accept header", async () => {
		const { fetch, calls } = stubFetch([{ body: {} }]);
		await createRestClient({
			baseUrl: "https://api.github.com",
			token: TOKEN,
			extraHeaders: {
				accept: "application/vnd.github+json",
				"x-github-api-version": "2022-11-28",
			},
			fetch,
		}).request("/user");
		expect(calls[0]?.headers.accept).toBe("application/vnd.github+json");
		expect(calls[0]?.headers["x-github-api-version"]).toBe("2022-11-28");
	});
});

describe("createRestClient — defaultQuery", () => {
	it("appends to every request URL", async () => {
		const { fetch, calls } = stubFetch([{ body: {} }]);
		await createRestClient({
			baseUrl: "https://api.vercel.com",
			token: TOKEN,
			defaultQuery: { teamId: "team_abc" },
			fetch,
		}).request("/projects");
		expect(calls[0]?.url).toBe("https://api.vercel.com/projects?teamId=team_abc");
	});
});

describe("createRestClient — 204 / no-content", () => {
	it("returns undefined for 204", async () => {
		const { fetch } = stubFetch([{ status: 204 }]);
		const result = await createRestClient({
			baseUrl: "https://api.example.com",
			token: TOKEN,
			fetch,
		}).request("/del");
		expect(result).toBeUndefined();
	});

	it("returns undefined when expectNoContent is set", async () => {
		const { fetch } = stubFetch([{ status: 200 }]);
		const result = await createRestClient({
			baseUrl: "https://api.example.com",
			token: TOKEN,
			fetch,
		}).request("/put", { expectNoContent: true });
		expect(result).toBeUndefined();
	});
});

describe("createRestClient — error handling", () => {
	it("throws ProviderApiError with status on non-2xx", async () => {
		const { fetch } = stubFetch([{ status: 401, text: "unauthorized" }]);
		const err = await createRestClient({
			baseUrl: "https://api.example.com",
			token: TOKEN,
			vendor: "Example",
			fetch,
		})
			.request("/user")
			.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as ProviderApiError).status).toBe(401);
		expect((err as ProviderApiError).message).toContain("Example GET /user → 401");
	});

	it("wraps transport failure as ProviderApiError with status 0", async () => {
		const fetch = vi.fn(async () => {
			throw new TypeError("fetch failed");
		}) as unknown as typeof globalThis.fetch;
		const err = await createRestClient({
			baseUrl: "https://api.example.com",
			token: TOKEN,
			vendor: "Example",
			fetch,
		})
			.request("/ping")
			.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as ProviderApiError).status).toBe(0);
		expect((err as ProviderApiError).message).toContain("Example GET /ping failed");
	});

	it("trims trailing slashes from baseUrl", async () => {
		const { fetch, calls } = stubFetch([{ body: {} }]);
		await createRestClient({
			baseUrl: "https://api.example.com///",
			token: TOKEN,
			fetch,
		}).request("/foo");
		expect(calls[0]?.url).toBe("https://api.example.com/foo");
	});
});

describe("createRestClient — path without leading slash", () => {
	it("prepends slash to path that doesn't start with /", async () => {
		const { fetch, calls } = stubFetch([{ body: {} }]);
		await createRestClient({
			baseUrl: "https://api.example.com",
			token: TOKEN,
			fetch,
		}).request("no-slash");
		expect(calls[0]?.url).toBe("https://api.example.com/no-slash");
	});
});

describe("createRestClient — per-request query params", () => {
	it("merges opts.query with defaultQuery", async () => {
		const { fetch, calls } = stubFetch([{ body: {} }]);
		await createRestClient({
			baseUrl: "https://api.example.com",
			token: TOKEN,
			defaultQuery: { global: "1" },
			fetch,
		}).request("/path", { query: { local: "2" } });
		expect(calls[0]?.url).toContain("global=1");
		expect(calls[0]?.url).toContain("local=2");
	});
});

describe("createRestClient — empty body response", () => {
	it("returns undefined for 200 with empty text body", async () => {
		const { fetch } = stubFetch([{ text: "" }]);
		const result = await createRestClient({
			baseUrl: "https://api.example.com",
			token: TOKEN,
			fetch,
		}).request("/empty");
		expect(result).toBeUndefined();
	});
});

describe("createRestClient — non-Error thrown by fetch", () => {
	it("wraps a string thrown by fetch as ProviderApiError", async () => {
		const fetch = vi.fn(async () => {
			throw "network gone";
		}) as unknown as typeof globalThis.fetch;
		const err = await createRestClient({
			baseUrl: "https://api.example.com",
			token: TOKEN,
			fetch,
		})
			.request("/ping")
			.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as ProviderApiError).message).toContain("network gone");
	});
});

describe("createRestClient — logger seam", () => {
	it("logs a debug line for the request and the response when a logger is provided", async () => {
		const { fetch } = stubFetch([{ body: {} }]);
		const logger = {
			debug: vi.fn(),
			info: vi.fn(),
			warn: vi.fn(),
			error: vi.fn(),
			child: vi.fn(),
			flush: vi.fn(),
		};
		await createRestClient({
			baseUrl: "https://api.example.com",
			token: TOKEN,
			vendor: "Example",
			fetch,
			logger,
		}).request("/ping");
		expect(logger.debug).toHaveBeenCalledWith({ vendor: "Example", method: "GET", path: "/ping" }, "request");
		expect(logger.debug).toHaveBeenCalledWith(
			{ vendor: "Example", method: "GET", path: "/ping", status: 200 },
			"response"
		);
	});

	it("does not throw when no logger is provided — the default is a silent no-op", async () => {
		const { fetch } = stubFetch([{ body: {} }]);
		await expect(
			createRestClient({
				baseUrl: "https://api.example.com",
				token: TOKEN,
				fetch,
			}).request("/ping")
		).resolves.toBeDefined();
	});
});

describe("createRestClient — errors seam", () => {
	it("reports a transport failure to the ErrorSink", async () => {
		const fetch = vi.fn(async () => {
			throw new TypeError("fetch failed");
		}) as unknown as typeof globalThis.fetch;
		const errors = {
			init: vi.fn(),
			startSpan: vi.fn(),
			captureException: vi.fn(),
			endSession: vi.fn(),
			flush: vi.fn(),
		};
		await createRestClient({
			baseUrl: "https://api.example.com",
			token: TOKEN,
			fetch,
			errors,
		})
			.request("/ping")
			.catch(() => {});
		expect(errors.captureException).toHaveBeenCalledWith(expect.any(ProviderApiError));
		expect((errors.captureException.mock.calls[0]?.[0] as ProviderApiError).status).toBe(0);
	});

	it("reports an unexpected 5xx to the ErrorSink", async () => {
		const { fetch } = stubFetch([{ status: 503, text: "unavailable" }]);
		const errors = {
			init: vi.fn(),
			startSpan: vi.fn(),
			captureException: vi.fn(),
			endSession: vi.fn(),
			flush: vi.fn(),
		};
		await createRestClient({
			baseUrl: "https://api.example.com",
			token: TOKEN,
			fetch,
			errors,
		})
			.request("/ping")
			.catch(() => {});
		expect(errors.captureException).toHaveBeenCalledTimes(1);
		expect((errors.captureException.mock.calls[0]?.[0] as ProviderApiError).status).toBe(503);
	});

	it("does NOT report an expected 4xx to the ErrorSink", async () => {
		const { fetch } = stubFetch([{ status: 404, text: "not found" }]);
		const errors = {
			init: vi.fn(),
			startSpan: vi.fn(),
			captureException: vi.fn(),
			endSession: vi.fn(),
			flush: vi.fn(),
		};
		await createRestClient({
			baseUrl: "https://api.example.com",
			token: TOKEN,
			fetch,
			errors,
		})
			.request("/ping")
			.catch(() => {});
		expect(errors.captureException).not.toHaveBeenCalled();
	});

	it("does not throw when no ErrorSink is provided — the default is a silent no-op", async () => {
		const { fetch } = stubFetch([{ status: 500 }]);
		const err = await createRestClient({
			baseUrl: "https://api.example.com",
			token: TOKEN,
			fetch,
		})
			.request("/ping")
			.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
	});
});

describe("createRestClient — apikey with default header name", () => {
	it("uses x-api-key when apiKeyHeader is not specified", async () => {
		const { fetch, calls } = stubFetch([{ body: {} }]);
		await createRestClient({
			baseUrl: "https://api.example.com",
			token: TOKEN,
			tokenScheme: "apikey",
			fetch,
		}).request("/ping");
		expect(calls[0]?.headers["x-api-key"]).toBe(TOKEN);
	});
});

describe("createRestClient — transport retries", () => {
	const failing = (code: string) => Object.assign(new TypeError("fetch failed"), { cause: { code } });
	const flaky = (failures: unknown[]) => {
		let calls = 0;
		const fetch = vi.fn(async () => {
			if (calls < failures.length) throw failures[calls++];
			calls++;
			return new Response("{}", { status: 200 });
		});
		return {
			fetch: fetch as unknown as typeof globalThis.fetch,
			count: () => fetch.mock.calls.length,
		};
	};
	const client = (f: typeof globalThis.fetch, extra: { retries?: number } = {}) =>
		createRestClient({
			baseUrl: "https://api.test",
			token: "t",
			vendor: "Test",
			fetch: f,
			retryDelayMs: 0,
			...extra,
		});

	it("sends a request again after a connect timeout and succeeds", async () => {
		const f = flaky([failing("UND_ERR_CONNECT_TIMEOUT")]);
		await expect(client(f.fetch).request("/x")).resolves.toEqual({});
		expect(f.count()).toBe(2);
	});

	it("repeats a write that never left, but not one that may have arrived", async () => {
		const never = flaky([failing("ENOTFOUND")]);
		await client(never.fetch).request("/x", { method: "POST", body: {} });
		expect(never.count()).toBe(2);
		const dropped = flaky([failing("ECONNRESET")]);
		await expect(client(dropped.fetch).request("/x", { method: "POST", body: {} })).rejects.toThrow(/ECONNRESET/);
		expect(dropped.count()).toBe(1);
	});

	it("repeats a read whose connection dropped", async () => {
		const f = flaky([failing("ECONNRESET")]);
		await client(f.fetch).request("/x");
		expect(f.count()).toBe(2);
	});

	it("gives up after the retries and names the cause", async () => {
		const f = flaky([
			failing("UND_ERR_CONNECT_TIMEOUT"),
			failing("UND_ERR_CONNECT_TIMEOUT"),
			failing("UND_ERR_CONNECT_TIMEOUT"),
		]);
		const err = await client(f.fetch)
			.request("/x")
			.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as Error).message).toBe("Test GET /x failed: TypeError: fetch failed (UND_ERR_CONNECT_TIMEOUT)");
		expect(f.count()).toBe(3);
	});

	it("tells a listener about each retry with the attempt it is about to make, until it stops listening", async () => {
		const events: RetryEvent[] = [];
		const stop = onRetry((e) => events.push(e));
		const f = flaky([failing("ECONNRESET"), failing("ECONNRESET")]);
		await client(f.fetch).request("/x");
		expect(events).toEqual([
			{ vendor: "Test", method: "GET", path: "/x", code: "ECONNRESET", attempt: 2, of: 3, delayMs: 0 },
			{ vendor: "Test", method: "GET", path: "/x", code: "ECONNRESET", attempt: 3, of: 3, delayMs: 0 },
		]);
		stop();
		await client(flaky([failing("ECONNRESET")]).fetch).request("/x");
		expect(events).toHaveLength(2);
	});

	it("leaves out a vendor it does not have, and survives a listener that throws", async () => {
		const events: RetryEvent[] = [];
		const stopBad = onRetry(() => {
			throw new Error("display broke");
		});
		const stop = onRetry((e) => events.push(e));
		try {
			const f = flaky([failing("ENOTFOUND")]);
			await createRestClient({
				baseUrl: "https://api.test",
				token: "t",
				fetch: f.fetch,
				retryDelayMs: 0,
			}).request("/y");
			expect(events[0]).toEqual({ method: "GET", path: "/y", code: "ENOTFOUND", attempt: 2, of: 3, delayMs: 0 });
			expect(f.count()).toBe(2);
		} finally {
			stopBad();
			stop();
		}
	});

	it("can be turned off, and leaves a failure with no known cause alone", async () => {
		const off = flaky([failing("ENOTFOUND")]);
		await expect(client(off.fetch, { retries: 0 }).request("/x")).rejects.toThrow(ProviderApiError);
		expect(off.count()).toBe(1);
		const bare = flaky([new TypeError("fetch failed")]);
		await expect(client(bare.fetch).request("/x")).rejects.toThrow(/fetch failed/);
		expect(bare.count()).toBe(1);
	});
});

describe("createRestClient — retried HTTP statuses", () => {
	/** Answers with each status in turn (`ok` once they run out), keeping the headers and body it was given. */
	const answering = (
		replies: Array<{ status: number; headers?: Record<string, string>; text?: string }>,
		after: { status: number; text: string } = { status: 200, text: "{}" }
	) => {
		let i = 0;
		const fetch = vi.fn(async () => {
			const next = replies[i++];
			if (next) return new Response(next.text ?? "{}", { status: next.status, headers: next.headers ?? {} });
			return new Response(after.text, { status: after.status });
		});
		return { fetch: fetch as unknown as typeof globalThis.fetch, count: () => fetch.mock.calls.length };
	};
	const client = (f: typeof globalThis.fetch, extra: { retries?: number; retryStatuses?: number[] } = {}) =>
		createRestClient({
			baseUrl: "https://api.test",
			token: "t",
			vendor: "Test",
			fetch: f,
			retryDelayMs: 0,
			retryStatuses: [500, 502, 503],
			...extra,
		});

	it("asks for a read again after a listed status, and returns the answer it then gets", async () => {
		const f = answering([{ status: 500 }], { status: 200, text: '{"ok":true}' });
		await expect(client(f.fetch).request("/x")).resolves.toEqual({ ok: true });
		expect(f.count()).toBe(2);
	});

	it("gives up after the retries, keeping the last status and body and saying how many sends it took", async () => {
		const f = answering([
			{ status: 503, text: "one" },
			{ status: 503, text: "two" },
			{ status: 503, text: "three" },
		]);
		const err = await client(f.fetch)
			.request("/x")
			.catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as ProviderApiError).status).toBe(503);
		expect((err as ProviderApiError).details).toBe("three");
		expect((err as Error).message).toBe("Test GET /x → 503 (after 3 attempts)");
		expect(f.count()).toBe(3);
	});

	it("quotes the vendor's id for the last answer, cf-ray first and x-request-id otherwise", async () => {
		const lastRay = answering([
			{ status: 500, headers: { "cf-ray": "first-ray" } },
			{ status: 500 },
			{ status: 500, headers: { "cf-ray": "last-ray", "x-request-id": "req-1" } },
		]);
		const ray = await client(lastRay.fetch)
			.request("/x")
			.catch((e: unknown) => e);
		expect((ray as Error).message).toBe("Test GET /x → 500 (after 3 attempts; cf-ray: last-ray)");

		const lastRequest = answering([
			{ status: 500 },
			{ status: 500 },
			{ status: 500, headers: { "x-request-id": "req-2" } },
		]);
		const request = await client(lastRequest.fetch)
			.request("/x")
			.catch((e: unknown) => e);
		expect((request as Error).message).toBe("Test GET /x → 500 (after 3 attempts; x-request-id: req-2)");
	});

	it("counts the sends it made when fewer retries were allowed", async () => {
		const f = answering([{ status: 500 }, { status: 502 }]);
		const err = await client(f.fetch, { retries: 1 })
			.request("/x")
			.catch((e: unknown) => e);
		expect((err as Error).message).toBe("Test GET /x → 502 (after 2 attempts)");
		expect(f.count()).toBe(2);
	});

	it("does not retry when no status is listed, so a client that does not ask behaves as before", async () => {
		const f = answering([{ status: 500 }]);
		const plain = createRestClient({ baseUrl: "https://api.test", token: "t", fetch: f.fetch, retryDelayMs: 0 });
		const err = await plain.request("/x").catch((e: unknown) => e);
		expect((err as Error).message).toBe("GET /x → 500");
		expect(f.count()).toBe(1);
	});

	it("does not retry a status that is not listed, such as a 404 or a 429", async () => {
		for (const status of [404, 429, 400]) {
			const f = answering([{ status }]);
			const err = await client(f.fetch)
				.request("/x")
				.catch((e: unknown) => e);
			expect((err as ProviderApiError).status).toBe(status);
			expect((err as Error).message).toBe(`Test GET /x → ${status}`);
			expect(f.count()).toBe(1);
		}
	});

	it("never repeats a write on a status, even a listed one", async () => {
		for (const method of ["POST", "PATCH", "PUT", "DELETE"] as const) {
			const f = answering([{ status: 503 }]);
			const err = await client(f.fetch)
				.request("/x", { method, body: {} })
				.catch((e: unknown) => e);
			expect((err as ProviderApiError).status).toBe(503);
			expect((err as Error).message).toBe(`Test ${method} /x → 503`);
			expect(f.count()).toBe(1);
		}
	});

	it("can be turned off with retries: 0", async () => {
		const f = answering([{ status: 500 }]);
		await expect(client(f.fetch, { retries: 0 }).request("/x")).rejects.toThrow(/→ 500$/);
		expect(f.count()).toBe(1);
	});

	it("tells a listener about each retry, with the status as its code", async () => {
		const events: RetryEvent[] = [];
		const stop = onRetry((e) => events.push(e));
		try {
			await client(answering([{ status: 502 }, { status: 500 }]).fetch).request("/x");
		} finally {
			stop();
		}
		expect(events).toEqual([
			{ vendor: "Test", method: "GET", path: "/x", code: "HTTP 502", attempt: 2, of: 3, delayMs: 0 },
			{ vendor: "Test", method: "GET", path: "/x", code: "HTTP 500", attempt: 3, of: 3, delayMs: 0 },
		]);
	});

	it("reports only the last answer to the error sink, not every one that is retried", async () => {
		const errors = {
			init: vi.fn(),
			startSpan: vi.fn(),
			captureException: vi.fn(),
			endSession: vi.fn(),
			flush: vi.fn(),
		};
		const f = answering([{ status: 500 }, { status: 500 }, { status: 500 }]);
		await createRestClient({
			baseUrl: "https://api.test",
			token: "t",
			fetch: f.fetch,
			retryDelayMs: 0,
			retryStatuses: [500],
			errors,
		})
			.request("/x")
			.catch(() => {});
		expect(errors.captureException).toHaveBeenCalledTimes(1);
		expect((errors.captureException.mock.calls[0]?.[0] as Error).message).toBe("GET /x → 500 (after 3 attempts)");
	});

	it("repeats a read that gets a listed status with no body at all", async () => {
		let n = 0;
		const f = vi.fn(async () =>
			n++ === 0 ? new Response(null, { status: 503 }) : new Response("{}", { status: 200 })
		);
		await expect(client(f as unknown as typeof globalThis.fetch).request("/x")).resolves.toEqual({});
		expect(f).toHaveBeenCalledTimes(2);
	});
});

describe("createRestClient defaults and unreadable bodies", () => {
	it("falls back to the global fetch when none is given", async () => {
		const spy = vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 }));
		vi.stubGlobal("fetch", spy);
		try {
			const rest = createRestClient({ baseUrl: "https://api.example.com", token: "t", vendor: "Example" });
			await rest.request("/ping");
			expect(spy).toHaveBeenCalledOnce();
		} finally {
			vi.unstubAllGlobals();
		}
	});

	it("still throws a ProviderApiError when an error body cannot be read", async () => {
		const failing = new Response("x", { status: 404 });
		Object.defineProperty(failing, "text", { value: () => Promise.reject(new Error("read failed")) });
		const rest = createRestClient({
			baseUrl: "https://api.example.com",
			token: "t",
			vendor: "Example",
			fetch: (async () => failing) as unknown as typeof globalThis.fetch,
		});
		const err = await rest.request("/missing").catch((e: unknown) => e);
		expect(err).toBeInstanceOf(ProviderApiError);
		expect((err as ProviderApiError).status).toBe(404);
		expect((err as ProviderApiError).details).toBe("");
	});
});

describe("createRestClient — abort signal", () => {
	const failing = (code: string) => Object.assign(new TypeError("fetch failed"), { cause: { code } });
	const make = (f: typeof globalThis.fetch, extra: Partial<Parameters<typeof createRestClient>[0]> = {}) =>
		createRestClient({ baseUrl: "https://api.test", token: "t", fetch: f, retryDelayMs: 0, ...extra });
	/** A fetch that never answers, and rejects like the real one when its signal aborts. */
	const hanging = () =>
		vi.fn(
			(_url: string | URL, init?: RequestInit) =>
				new Promise<Response>((_resolve, reject) => {
					init?.signal?.addEventListener("abort", () => reject(init.signal!.reason), { once: true });
				})
		);

	it("hands the signal to fetch", async () => {
		const f = stubFetch([{}]);
		const controller = new AbortController();
		const spy = vi.fn(f.fetch);
		await make(spy as unknown as typeof fetch).request("/x", { signal: controller.signal });
		expect(spy.mock.calls[0]![1]!.signal).toBe(controller.signal);
	});

	it("sends nothing when the signal is already aborted", async () => {
		const f = stubFetch([{}]);
		const spy = vi.fn(f.fetch);
		const err = await make(spy as unknown as typeof fetch)
			.request("/x", { signal: AbortSignal.abort() })
			.catch((e: unknown) => e);
		expect((err as Error).name).toBe("AbortError");
		expect(spy).not.toHaveBeenCalled();
	});

	it("rejects with the abort, unwrapped and unreported, when aborted during the request", async () => {
		const fetchMock = hanging();
		const errors = { captureException: vi.fn(), captureMessage: vi.fn(), init: vi.fn(), flush: vi.fn() };
		const controller = new AbortController();
		const pending = make(fetchMock as unknown as typeof fetch, { errors: errors as never }).request("/x", {
			signal: controller.signal,
		});
		controller.abort();
		const err = await pending.catch((e: unknown) => e);
		expect(err).not.toBeInstanceOf(ProviderApiError);
		expect((err as Error).name).toBe("AbortError");
		expect(errors.captureException).not.toHaveBeenCalled();
	});

	it("throws the reason given to abort()", async () => {
		const fetchMock = hanging();
		const controller = new AbortController();
		const pending = make(fetchMock as unknown as typeof fetch).request("/x", { signal: controller.signal });
		const reason = new Error("moved the pin");
		controller.abort(reason);
		await expect(pending).rejects.toBe(reason);
	});

	it("does not retry an aborted request, even one that looks like a retryable failure", async () => {
		const controller = new AbortController();
		const fetchMock = vi.fn(async () => {
			controller.abort();
			throw failing("ECONNRESET");
		});
		const heard: RetryEvent[] = [];
		const stop = onRetry((e) => heard.push(e));
		const err = await make(fetchMock as unknown as typeof fetch)
			.request("/x", { signal: controller.signal })
			.catch((e: unknown) => e);
		stop();
		expect(err).not.toBeInstanceOf(ProviderApiError);
		expect(fetchMock).toHaveBeenCalledTimes(1);
		expect(heard).toEqual([]);
	});

	it("still honours the signal on a retry path: the signal is passed to every attempt", async () => {
		const controller = new AbortController();
		let n = 0;
		const fetchMock = vi.fn(async (_url: string | URL, _init?: RequestInit) => {
			if (n++ === 0) throw failing("ECONNRESET");
			return new Response("{}", { status: 200 });
		});
		await make(fetchMock as unknown as typeof fetch).request("/x", { signal: controller.signal });
		expect(fetchMock).toHaveBeenCalledTimes(2);
		expect(fetchMock.mock.calls[0]![1]!.signal).toBe(controller.signal);
		expect(fetchMock.mock.calls[1]![1]!.signal).toBe(controller.signal);
	});

	it("stops a retry that is waiting when the signal aborts", async () => {
		const controller = new AbortController();
		const fetchMock = vi.fn(async () => {
			throw failing("ECONNRESET");
		});
		const pending = make(fetchMock as unknown as typeof fetch, { retryDelayMs: 60_000 }).request("/x", {
			signal: controller.signal,
		});
		const stop = onRetry(() => controller.abort());
		const err = await pending.catch((e: unknown) => e);
		stop();
		expect((err as Error).name).toBe("AbortError");
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});

	it("does not retry an aborted read on a listed status", async () => {
		const controller = new AbortController();
		const fetchMock = vi.fn(async () => {
			const res = new Response("", { status: 503 });
			controller.abort();
			return res;
		});
		const err = await make(fetchMock as unknown as typeof fetch, { retryStatuses: [503] })
			.request("/x", { signal: controller.signal })
			.catch((e: unknown) => e);
		expect((err as Error).name).toBe("AbortError");
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});
});

describe("createRestClient — a token function", () => {
	it("is called for each request, so a token that changes while the client lives is read fresh", async () => {
		const { fetch, calls } = stubFetch([{ body: {} }, { body: {} }]);
		let n = 0;
		const client = createRestClient({ baseUrl: "https://api.example.com", token: () => `jwt-${++n}`, fetch });
		await client.request("/a");
		await client.request("/b");
		expect(calls.map((call) => call.headers.authorization)).toEqual(["Bearer jwt-1", "Bearer jwt-2"]);
	});

	it("may be async, and is not called at creation", async () => {
		const { fetch, calls } = stubFetch([{ body: {} }]);
		const token = vi.fn(async () => "later");
		const client = createRestClient({ baseUrl: "https://api.example.com", token, fetch });
		expect(token).not.toHaveBeenCalled();
		await client.request("/ping");
		expect(token).toHaveBeenCalledTimes(1);
		expect(calls[0]?.headers.authorization).toBe("Bearer later");
	});

	it("is read once for a request, and a retry sends the same value", async () => {
		const { fetch, calls } = stubFetch([{ status: 503, body: {} }, { body: {} }]);
		const token = vi.fn(() => "once");
		await createRestClient({
			baseUrl: "https://api.example.com",
			token,
			fetch,
			retryStatuses: [503],
			retryDelayMs: 0,
		}).request("/ping");
		expect(token).toHaveBeenCalledTimes(1);
		expect(calls.map((call) => call.headers.authorization)).toEqual(["Bearer once", "Bearer once"]);
	});

	it("follows the token scheme, and leaves extraHeaders the last word", async () => {
		const { fetch, calls } = stubFetch([{ body: {} }, { body: {} }, { body: {} }]);
		await createRestClient({
			baseUrl: "https://api.example.com",
			token: () => "k",
			tokenScheme: "apikey",
			apiKeyHeader: "x-key",
			fetch,
		}).request("/a");
		await createRestClient({
			baseUrl: "https://api.example.com",
			token: () => "dXNlcg==",
			tokenScheme: "basic",
			fetch,
		}).request("/b");
		await createRestClient({
			baseUrl: "https://api.example.com",
			token: () => "t",
			extraHeaders: { authorization: "Custom override" },
			fetch,
		}).request("/c");
		expect(calls[0]?.headers["x-key"]).toBe("k");
		expect(calls[0]?.headers.authorization).toBeUndefined();
		expect(calls[1]?.headers.authorization).toBe("Basic dXNlcg==");
		expect(calls[2]?.headers.authorization).toBe("Custom override");
	});

	it("sends nothing and rejects with the function's own error when it throws", async () => {
		const { fetch, calls } = stubFetch([{ body: {} }]);
		const client = createRestClient({
			baseUrl: "https://api.example.com",
			token: () => {
				throw new Error("cannot sign");
			},
			fetch,
		});
		await expect(client.request("/ping")).rejects.toThrow("cannot sign");
		expect(calls).toEqual([]);
	});
});
