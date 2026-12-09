import type { IncomingMessage } from "node:http";
import { Readable } from "node:stream";

import { describe, expect, it } from "vitest";

import { BODY_TOO_LARGE, toWebRequest } from "./to-web-request.js";

/** An incoming message with a method, URL, headers and body chunks, which is all `toWebRequest()` reads. */
function incoming(
	over: { method?: string; url?: string; headers?: IncomingMessage["headers"]; chunks?: string[] } = {}
): IncomingMessage {
	const stream = Readable.from((over.chunks ?? []).map((chunk) => Buffer.from(chunk))) as IncomingMessage;
	stream.method = over.method ?? "POST";
	stream.url = over.url ?? "/api/webhook";
	stream.headers = over.headers ?? { host: "sentinel.example" };
	return stream;
}

describe("toWebRequest", () => {
	it("keeps the method, the path and the query string", async () => {
		const request = (await toWebRequest(
			incoming({ method: "GET", url: "/api/scheduled?task=sync-prs" })
		)) as Request;
		expect(request.method).toBe("GET");
		expect(new URL(request.url).pathname).toBe("/api/scheduled");
		expect(new URL(request.url).searchParams.get("task")).toBe("sync-prs");
		expect(new URL(request.url).host).toBe("sentinel.example");
	});

	it("reads the body in full, as the exact bytes, across chunks", async () => {
		const request = (await toWebRequest(incoming({ chunks: ['{"a":', "1}", " ünï"] }))) as Request;
		expect(await request.text()).toBe('{"a":1} ünï');
	});

	it("copies the headers, a repeated one included", async () => {
		const request = (await toWebRequest(
			incoming({
				headers: {
					host: "h",
					"x-hub-signature-256": "sha256=abc",
					"x-twice": ["one", "two"],
				},
			})
		)) as Request;
		expect(request.headers.get("x-hub-signature-256")).toBe("sha256=abc");
		expect(request.headers.get("x-twice")).toBe("one, two");
	});

	it("gives a GET or HEAD no body", async () => {
		const get = (await toWebRequest(incoming({ method: "GET" }))) as Request;
		const head = (await toWebRequest(incoming({ method: "HEAD" }))) as Request;
		expect(get.body).toBeNull();
		expect(head.body).toBeNull();
	});

	it("falls back to localhost with no Host header and to / with no URL", async () => {
		const stream = incoming({ headers: {} });
		(stream as { url?: string }).url = undefined;
		const request = (await toWebRequest(stream)) as Request;
		expect(request.url).toBe("http://localhost/");
	});

	it("takes a request with no method as a GET", async () => {
		const stream = incoming();
		(stream as { method?: string }).method = undefined;
		const request = (await toWebRequest(stream)) as Request;
		expect(request.method).toBe("GET");
		expect(request.body).toBeNull();
	});

	it("skips a header whose value is undefined", async () => {
		const request = (await toWebRequest(
			incoming({ headers: { host: "h", "x-set": "yes", "x-unset": undefined } })
		)) as Request;
		expect(request.headers.get("x-set")).toBe("yes");
		expect(request.headers.has("x-unset")).toBe(false);
	});

	it("refuses a body over the limit instead of reading it all", async () => {
		const result = await toWebRequest(incoming({ chunks: ["12345", "67890"] }), 8);
		expect(result).toBe(BODY_TOO_LARGE);
	});

	it("accepts a body exactly at the limit", async () => {
		const request = (await toWebRequest(incoming({ chunks: ["12345678"] }), 8)) as Request;
		expect(await request.text()).toBe("12345678");
	});

	it("throws on a Host that makes no URL, for the caller to answer 400", async () => {
		await expect(toWebRequest(incoming({ headers: { host: "bad host" } }))).rejects.toThrow(TypeError);
	});
});
