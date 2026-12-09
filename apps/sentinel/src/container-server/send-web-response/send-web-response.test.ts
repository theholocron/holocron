import type { ServerResponse } from "node:http";

import { describe, expect, it, vi } from "vitest";

import { sendWebResponse } from "./send-web-response.js";

/** A response that records what was written. */
function recorder() {
	const writeHead = vi.fn();
	const end = vi.fn();
	return { res: { writeHead, end } as unknown as ServerResponse, writeHead, end };
}

describe("sendWebResponse", () => {
	it("writes the status, the headers and the body", async () => {
		const { res, writeHead, end } = recorder();
		await sendWebResponse(
			res,
			new Response('{"ok":true}', { status: 202, headers: { "content-type": "application/json", "x-a": "1" } })
		);

		expect(writeHead).toHaveBeenCalledWith(202, { "content-type": "application/json", "x-a": "1" });
		expect(Buffer.from(end.mock.calls[0]![0] as Buffer).toString()).toBe('{"ok":true}');
	});

	it("writes an empty body as an empty buffer", async () => {
		const { res, end } = recorder();
		await sendWebResponse(res, new Response(null, { status: 204 }));
		expect((end.mock.calls[0]![0] as Buffer).length).toBe(0);
	});

	it("keeps a non-ASCII body byte for byte", async () => {
		const { res, end } = recorder();
		await sendWebResponse(res, new Response("héllo ✓"));
		expect(Buffer.from(end.mock.calls[0]![0] as Buffer).toString("utf8")).toBe("héllo ✓");
	});
});
