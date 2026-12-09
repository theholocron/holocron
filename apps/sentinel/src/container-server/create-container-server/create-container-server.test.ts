import { type IncomingMessage, request as httpRequest, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { Readable } from "node:stream";

import { afterEach, describe, expect, it, vi } from "vitest";

import { createContainerServer } from "./create-container-server.js";
import type { ContainerServer, ContainerServerOptions } from "./create-container-server.type.js";

const ENV = { SENTINEL_WEBHOOK_SECRET: "s3cret", CRON_SECRET: "cron" } as unknown as ContainerServerOptions["env"];

const running: ContainerServer[] = [];

/** Starts a server on a free port with fake handlers, and a fetch bound to it. */
async function start(over: Partial<ContainerServerOptions> = {}) {
	const logger = { error: vi.fn() };
	const container = createContainerServer({ env: ENV, logger, ...over });
	running.push(container);
	await new Promise<void>((resolve) => container.server.listen(0, "127.0.0.1", resolve));
	const { port } = container.server.address() as AddressInfo;
	const get = (path: string, init?: RequestInit) => fetch(`http://127.0.0.1:${port}${path}`, init);
	return { ...container, logger, get, port };
}

afterEach(async () => {
	for (const { server } of running.splice(0)) {
		server.closeAllConnections();
		await new Promise<void>((resolve) => server.close(() => resolve()));
	}
});

describe("createContainerServer", () => {
	describe("GET /healthz", () => {
		it("answers 200 ok and reads nothing", async () => {
			const webhook = vi.fn();
			const { get } = await start({ webhook });
			const res = await get("/healthz");
			expect(res.status).toBe(200);
			expect(await res.text()).toBe("ok");
			expect(webhook).not.toHaveBeenCalled();
		});

		it("answers a HEAD too, and 405 with the allowed methods for any other", async () => {
			const { get } = await start();
			expect((await get("/healthz", { method: "HEAD" })).status).toBe(200);
			const post = await get("/healthz", { method: "POST" });
			expect(post.status).toBe(405);
			expect(post.headers.get("allow")).toBe("GET, HEAD");
		});

		it("ignores a query string", async () => {
			const { get } = await start();
			expect((await get("/healthz?probe=1")).status).toBe(200);
		});
	});

	it("answers 404 for any other path, handlers untouched", async () => {
		const webhook = vi.fn();
		const scheduled = vi.fn();
		const { get } = await start({ webhook, scheduled });
		expect((await get("/")).status).toBe(404);
		expect((await get("/api/other")).status).toBe(404);
		expect((await get("/api/webhook/extra", { method: "POST" })).status).toBe(404);
		expect(webhook).not.toHaveBeenCalled();
		expect(scheduled).not.toHaveBeenCalled();
	});

	describe("POST /api/webhook", () => {
		it("hands the handler the request with its exact body and headers, and the bindings", async () => {
			const seen: { body?: string; signature?: string | null; method?: string } = {};
			const webhook = vi.fn(async (request: Request, _env?: unknown) => {
				seen.body = await request.text();
				seen.signature = request.headers.get("x-hub-signature-256");
				seen.method = request.method;
				return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
			});
			const { get } = await start({ webhook: webhook as never });

			const res = await get("/api/webhook", {
				method: "POST",
				body: '{"zen":"ok"}',
				headers: { "x-hub-signature-256": "sha256=abc", "content-type": "application/json" },
			});

			expect(seen).toEqual({ body: '{"zen":"ok"}', signature: "sha256=abc", method: "POST" });
			expect(webhook.mock.calls[0]![1]).toBe(ENV);
			expect(res.status).toBe(200);
			expect(res.headers.get("content-type")).toBe("application/json");
			expect(await res.text()).toBe("{}");
		});

		it("gives the handler a waitUntil that keeps the work, and the answer does not wait for it", async () => {
			let finish!: () => void;
			const longWork = new Promise<void>((resolve) => {
				finish = resolve;
			});
			const webhook = vi.fn(
				async (_request: Request, _env: unknown, options?: { waitUntil?: (p: Promise<unknown>) => void }) => {
					options?.waitUntil?.(longWork);
					return new Response("accepted", { status: 202 });
				}
			);
			const { get, work } = await start({ webhook: webhook as never });

			const res = await get("/api/webhook", { method: "POST", body: "{}" });
			expect(res.status).toBe(202);
			expect(work.pending()).toBe(1);

			const drained = work.drain(5_000);
			finish();
			expect(await drained).toEqual({ drained: true, pending: 0 });
		});

		it("logs work that fails after the answer and keeps serving", async () => {
			const webhook = vi.fn(
				async (_request: Request, _env: unknown, options?: { waitUntil?: (p: Promise<unknown>) => void }) => {
					options?.waitUntil?.(Promise.reject(new Error("check run failed")));
					return new Response(null, { status: 202 });
				}
			);
			const { get, work, logger } = await start({ webhook: webhook as never });

			expect((await get("/api/webhook", { method: "POST", body: "{}" })).status).toBe(202);
			await work.drain(1_000);

			expect(logger.error).toHaveBeenCalledWith("container server: work after the response failed", {
				err: "check run failed",
			});
			expect((await get("/healthz")).status).toBe(200);
		});

		it("leaves the method to the real handler, which refuses anything but POST", async () => {
			const { get } = await start();
			const res = await get("/api/webhook");
			expect(res.status).toBe(405);
			expect(await res.text()).toBe("Method Not Allowed");
		});

		it("answers 413 for a body over the limit, without calling the handler", async () => {
			const webhook = vi.fn();
			const { get } = await start({ webhook, maxBodyBytes: 16 });
			const res = await get("/api/webhook", { method: "POST", body: "x".repeat(64) });
			expect(res.status).toBe(413);
			expect(webhook).not.toHaveBeenCalled();
		});
	});

	describe("/api/scheduled", () => {
		it("hands the handler the request with its query string, as a cron call has it", async () => {
			const seen: { task?: string | null; auth?: string | null; method?: string } = {};
			const scheduled = vi.fn(async (request: Request, _env?: unknown) => {
				seen.task = new URL(request.url).searchParams.get("task");
				seen.auth = request.headers.get("authorization");
				seen.method = request.method;
				return new Response(JSON.stringify({ dispatched: true }), { status: 200 });
			});
			const { get } = await start({ scheduled: scheduled as never });

			const res = await get("/api/scheduled?task=sync-prs", { headers: { authorization: "Bearer cron" } });

			expect(seen).toEqual({ task: "sync-prs", auth: "Bearer cron", method: "GET" });
			expect(scheduled.mock.calls[0]![1]).toBe(ENV);
			expect(res.status).toBe(200);
			expect(await res.json()).toEqual({ dispatched: true });
		});

		it("is the real handler's answer by default: no secret is a 503, never a crash", async () => {
			const { get } = await start({ env: {} as never });
			const res = await get("/api/scheduled?task=sync-prs");
			expect(res.status).toBe(503);
		});
	});

	describe("when something goes wrong", () => {
		it("answers 500 with no detail when a handler throws, and logs the reason", async () => {
			const webhook = vi.fn(async () => {
				throw new Error("private key at /etc/secret is unreadable");
			});
			const { get, logger } = await start({ webhook: webhook as never });

			const res = await get("/api/webhook", { method: "POST", body: "{}" });

			expect(res.status).toBe(500);
			expect(await res.text()).toBe("Internal Server Error");
			expect(logger.error).toHaveBeenCalledWith("container server: a handler threw", {
				path: "/api/webhook",
				err: "private key at /etc/secret is unreadable",
			});
			expect((await get("/healthz")).status).toBe(200);
		});

		it("logs a thrown value that is not an Error as text", async () => {
			const webhook = vi.fn(async () => {
				throw "plain string";
			});
			const { get, logger } = await start({ webhook: webhook as never });
			await get("/api/webhook", { method: "POST", body: "{}" });
			expect(logger.error).toHaveBeenCalledWith(
				"container server: a handler threw",
				expect.objectContaining({ err: "plain string" })
			);
		});

		it("answers 400 when the Host header makes no URL", async () => {
			const { port } = await start();
			const status = await new Promise<number>((resolve, reject) => {
				const req = httpRequest(
					{ host: "127.0.0.1", port, path: "/api/webhook", method: "POST", headers: { host: "[bad" } },
					(res) => {
						res.resume();
						resolve(res.statusCode ?? 0);
					}
				);
				req.on("error", reject);
				req.end("{}");
			});
			expect(status).toBe(400);
		});

		it("answers 500 when the response cannot be read, before sending any of it", async () => {
			const broken = {
				status: 200,
				headers: new Headers(),
				arrayBuffer: async () => {
					throw new Error("body broke");
				},
			} as unknown as Response;
			const { get } = await start({ webhook: (async () => broken) as never });
			const res = await get("/api/webhook", { method: "POST", body: "{}" });
			expect(res.status).toBe(500);
		});
	});

	describe("a request the server hands over directly", () => {
		/** What the request listener reads of a request, and what it writes to a response. */
		function fakeRequest(over: { url?: string; method?: string } = {}) {
			const req = Readable.from([]) as IncomingMessage;
			req.url = over.url;
			req.method = over.method ?? "POST";
			req.headers = { host: "sentinel.example" };
			return req;
		}
		function fakeResponse(headersSent: boolean) {
			const writeHead = vi.fn();
			const end = vi.fn();
			return { res: { headersSent, writeHead, end } as unknown as ServerResponse, writeHead, end };
		}
		/** Emits a request to the server and waits for the response to be ended. */
		async function emit(
			container: ContainerServer,
			req: IncomingMessage,
			end: ReturnType<typeof vi.fn>,
			res: ServerResponse
		) {
			const ended = new Promise<void>((resolve) => end.mockImplementation(() => resolve()));
			container.server.emit("request", req, res);
			await ended;
		}

		it("treats a request with no URL as the root, which is a 404", async () => {
			const container = createContainerServer({ env: ENV, logger: { error: vi.fn() } });
			const { res, writeHead, end } = fakeResponse(false);
			await emit(container, fakeRequest({ url: undefined, method: "GET" }), end, res);
			expect(writeHead).toHaveBeenCalledWith(404, expect.any(Object));
		});

		it("ends the response without a second status when a handler throws after the headers went out", async () => {
			const logger = { error: vi.fn() };
			const webhook = (async () => {
				throw new Error("late failure");
			}) as never;
			const container = createContainerServer({ env: ENV, logger, webhook });
			const { res, writeHead, end } = fakeResponse(true);
			await emit(container, fakeRequest({ url: "/api/webhook" }), end, res);

			expect(writeHead).not.toHaveBeenCalled();
			expect(end).toHaveBeenCalledWith();
			expect(logger.error).toHaveBeenCalledWith("container server: a handler threw", {
				path: "/api/webhook",
				err: "late failure",
			});
		});
	});

	it("uses console when no logger is given", async () => {
		const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
		try {
			const container = createContainerServer({
				env: ENV,
				webhook: (async () => {
					throw new Error("to the console");
				}) as never,
			});
			running.push(container);
			await new Promise<void>((resolve) => container.server.listen(0, "127.0.0.1", resolve));
			const { port } = container.server.address() as AddressInfo;
			await fetch(`http://127.0.0.1:${port}/api/webhook`, { method: "POST", body: "{}" });
			expect(spy).toHaveBeenCalledWith(
				"container server: a handler threw",
				expect.objectContaining({ err: "to the console" })
			);
		} finally {
			spy.mockRestore();
		}
	});
});
