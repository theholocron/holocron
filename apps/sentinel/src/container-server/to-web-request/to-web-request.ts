import type { IncomingMessage } from "node:http";

/**
 * The largest body read. GitHub caps a webhook payload at 25 MB, so this is that and a little room; a larger body is
 * refused before it fills memory.
 */
export const MAX_BODY_BYTES = 26 * 1024 * 1024;

/** What {@link toWebRequest} returns for a body over the limit. */
export const BODY_TOO_LARGE = "too-large";

/**
 * Turns Node's request into the web `Request` that Sentinel's handlers take (`handleWebhookRequest`,
 * `handleScheduledRequest`), which is what Vercel hands them directly. The URL keeps its query string (the scheduled
 * route needs `?task=`), the headers are copied whole (the webhook signature is one), and a body is read in full, since
 * a handler verifies the signature over the exact bytes.
 *
 * @param req - The incoming request.
 * @param maxBytes - The body limit, `MAX_BODY_BYTES` by default.
 * @returns The `Request`, or {@link BODY_TOO_LARGE} when the body passes the limit.
 * @throws {TypeError} When the `Host` header makes no valid URL.
 */
export async function toWebRequest(
	req: IncomingMessage,
	maxBytes: number = MAX_BODY_BYTES
): Promise<Request | typeof BODY_TOO_LARGE> {
	const method = req.method ?? "GET";
	const url = `http://${req.headers.host ?? "localhost"}${req.url ?? "/"}`;
	const headers = new Headers();
	for (const [name, value] of Object.entries(req.headers)) {
		if (value === undefined) continue;
		for (const each of Array.isArray(value) ? value : [value]) headers.append(name, each);
	}

	if (method === "GET" || method === "HEAD") return new Request(url, { method, headers });

	const chunks: Buffer[] = [];
	let size = 0;
	for await (const chunk of req) {
		const buffer = chunk as Buffer;
		size += buffer.length;
		if (size > maxBytes) return BODY_TOO_LARGE;
		chunks.push(buffer);
	}
	return new Request(url, { method, headers, body: new Uint8Array(Buffer.concat(chunks)) });
}
