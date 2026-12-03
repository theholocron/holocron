import { describe, expect, it, vi } from "vitest";

import { webhookRow } from "./webhook-row.js";

const respond = (status: number) => vi.fn(async () => new Response(null, { status })) as unknown as typeof fetch;

describe("webhookRow", () => {
	it("is ok when a GET answers 405, and asks the instance's own webhook", async () => {
		const fetchMock = respond(405);
		const row = await webhookRow({ domain: "sentinel-preview.example.dev", fetch: fetchMock });
		expect(fetchMock).toHaveBeenCalledWith("https://sentinel-preview.example.dev/api/webhook", { method: "GET" });
		expect(row).toMatchObject({
			id: "instance:webhook",
			status: "ok",
			detail: expect.stringContaining("answers 405"),
		});
	});

	it("fails with the status when the answer is not 405", async () => {
		const row = await webhookRow({ domain: "d.example.dev", fetch: respond(404) });
		expect(row).toMatchObject({ status: "fail", detail: expect.stringContaining("answers 404, not 405") });
	});

	it("fails with the reason when the address cannot be reached", async () => {
		const row = await webhookRow({
			domain: "d.example.dev",
			fetch: vi.fn(async () => {
				throw new Error("getaddrinfo ENOTFOUND");
			}) as unknown as typeof fetch,
		});
		expect(row).toMatchObject({
			status: "fail",
			detail: expect.stringContaining("could not be reached: getaddrinfo ENOTFOUND"),
		});
	});

	it("uses the global fetch when none is given", async () => {
		const original = globalThis.fetch;
		globalThis.fetch = respond(405);
		try {
			expect((await webhookRow({ domain: "d.example.dev" })).status).toBe("ok");
		} finally {
			globalThis.fetch = original;
		}
	});
});
