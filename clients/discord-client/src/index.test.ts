import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it, vi } from "vitest";

import { createDiscordClient, parseWebhookUrl } from "./index.js";

const BASE = "https://discord.test/api/v10";

function makeClient(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	const client = createDiscordClient({ baseUrl: BASE, fetch });
	return { client, calls };
}

describe("createDiscordClient", () => {
	it("targets the default Discord base URL when no override is given", async () => {
		const { fetch, calls } = stubFetch([{ body: { id: "w1", name: "hooks" } }]);
		const client = createDiscordClient({ fetch });
		await client.webhooks.get("w1", "tok");
		expect(calls[0]?.url).toContain("https://discord.com/api/v10");
	});

	it("respects baseUrl override", async () => {
		const { client, calls } = makeClient([{ body: { id: "w1", name: "hooks" } }]);
		await client.webhooks.get("w1", "tok");
		expect(calls[0]?.url).toContain(BASE);
	});

	it("sends no Authorization header -- the id+token are in the URL path", async () => {
		const { client, calls } = makeClient([{ body: { id: "w1", name: "hooks" } }]);
		await client.webhooks.get("w1", "tok");
		expect(calls[0]?.headers.authorization).toBeUndefined();
	});
});

describe("webhooks.get", () => {
	it("GET /webhooks/:id/:token", async () => {
		const { client, calls } = makeClient([{ body: { id: "w1", name: "hooks", guild_id: "g1" } }]);
		const result = await client.webhooks.get("w1", "tok");
		expect(calls[0]?.url).toBe(`${BASE}/webhooks/w1/tok`);
		expect(calls[0]?.method).toBe("GET");
		expect(result).toEqual({ id: "w1", name: "hooks", guild_id: "g1" });
	});

	it("throws ProviderApiError on a non-2xx response", async () => {
		const { client } = makeClient([{ status: 404, body: { message: "Unknown Webhook" } }]);
		const err = await client.webhooks.get("w1", "bad-tok").catch((e: unknown) => e);
		expect((err as Error).name).toBe("ProviderApiError");
	});

	it("wraps a transport failure as ProviderApiError with status 0", async () => {
		const fetch = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
		const client = createDiscordClient({ baseUrl: BASE, fetch: fetch as unknown as typeof globalThis.fetch });
		const err = await client.webhooks.get("w1", "tok").catch((e: unknown) => e);
		expect((err as Error).name).toBe("ProviderApiError");
		expect((err as { status: number }).status).toBe(0);
	});

	it("stringifies a non-Error throw in the transport-failure message", async () => {
		const fetch = vi.fn().mockRejectedValue("plain string boom");
		const client = createDiscordClient({ baseUrl: BASE, fetch: fetch as unknown as typeof globalThis.fetch });
		const err = await client.webhooks.get("w1", "tok").catch((e: unknown) => e);
		expect((err as Error).message).toMatch(/plain string boom/);
	});
});

describe("webhooks.execute", () => {
	it("POST /webhooks/:id/:token with content", async () => {
		const { client, calls } = makeClient([{ status: 204 }]);
		await client.webhooks.execute("w1", "tok", "hello");
		expect(calls[0]?.method).toBe("POST");
		expect(calls[0]?.url).toBe(`${BASE}/webhooks/w1/tok`);
		// flags 4 is SUPPRESS_EMBEDS: a link in the text draws no preview card.
		expect(calls[0]?.body).toEqual({ content: "hello", flags: 4 });
	});

	it("throws ProviderApiError on a non-2xx response", async () => {
		const { client } = makeClient([{ status: 400, body: { message: "bad content" } }]);
		const err = await client.webhooks.execute("w1", "tok", "hello").catch((e: unknown) => e);
		expect((err as Error).name).toBe("ProviderApiError");
	});

	it("wraps a transport failure as ProviderApiError with status 0", async () => {
		const fetch = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
		const client = createDiscordClient({ baseUrl: BASE, fetch: fetch as unknown as typeof globalThis.fetch });
		const err = await client.webhooks.execute("w1", "tok", "hello").catch((e: unknown) => e);
		expect((err as Error).name).toBe("ProviderApiError");
		expect((err as { status: number }).status).toBe(0);
	});

	it("stringifies a non-Error throw in the transport-failure message", async () => {
		const fetch = vi.fn().mockRejectedValue("plain string boom");
		const client = createDiscordClient({ baseUrl: BASE, fetch: fetch as unknown as typeof globalThis.fetch });
		const err = await client.webhooks.execute("w1", "tok", "hello").catch((e: unknown) => e);
		expect((err as Error).message).toMatch(/plain string boom/);
	});
});

describe("webhooks.editMessage", () => {
	it("PATCH /webhooks/:id/:token/messages/:id with only the flags", async () => {
		const { client, calls } = makeClient([{ body: { id: "m1", flags: 4 } }]);
		await client.webhooks.editMessage("w1", "tok", "m1", { flags: 4 });
		expect(calls[0]).toMatchObject({
			method: "PATCH",
			url: `${BASE}/webhooks/w1/tok/messages/m1`,
			body: { flags: 4 },
		});
		expect(calls[0]?.headers.authorization).toBeUndefined();
	});

	it("throws ProviderApiError with the status on a non-2xx answer, and never names the token", async () => {
		const { client } = makeClient([{ status: 404, body: { message: "Unknown Message", code: 10008 } }]);
		const err = await client.webhooks.editMessage("w1", "secret-tok", "m1", { flags: 4 }).catch((e: unknown) => e);
		expect((err as Error).name).toBe("ProviderApiError");
		expect((err as { status: number }).status).toBe(404);
		expect((err as Error).message).not.toMatch(/secret-tok/);
	});

	describe("a 429", () => {
		const limited = (headers: Record<string, string> = {}, body: unknown = {}) =>
			new Response(JSON.stringify(body), { status: 429, headers });
		const ok = () => new Response(JSON.stringify({ id: "m1", flags: 4 }), { status: 200 });
		const clientOf = (responses: Response[]) => {
			const fetch = vi.fn(async () => responses.shift() ?? ok());
			const sleep = vi.fn(async () => {});
			return {
				fetch,
				sleep,
				client: createDiscordClient({
					baseUrl: BASE,
					fetch: fetch as unknown as typeof globalThis.fetch,
					sleep,
				}),
			};
		};

		it("is waited out for the retry-after header and sent again", async () => {
			const { client, fetch, sleep } = clientOf([limited({ "retry-after": "1.5" })]);
			await client.webhooks.editMessage("w1", "tok", "m1", { flags: 4 });
			expect(fetch).toHaveBeenCalledTimes(2);
			expect(sleep).toHaveBeenCalledWith(1500);
		});

		it("uses the body's retry_after when there is no header", async () => {
			const { client, sleep } = clientOf([limited({}, { retry_after: 0.25 })]);
			await client.webhooks.editMessage("w1", "tok", "m1", { flags: 4 });
			expect(sleep).toHaveBeenCalledWith(250);
		});

		it("waits a second when Discord gives no delay at all", async () => {
			// Not JSON at all (a proxy's HTML page, say), so reading the body fails and the default applies.
			const { client, sleep } = clientOf([new Response("<html>slow down</html>", { status: 429 })]);
			await client.webhooks.editMessage("w1", "tok", "m1", { flags: 4 });
			expect(sleep).toHaveBeenCalledWith(1000);
		});

		it("is given up on, as a 429, when Discord asks for longer than the cap", async () => {
			const { client, fetch, sleep } = clientOf([limited({ "retry-after": "600" })]);
			const err = await client.webhooks.editMessage("w1", "tok", "m1", { flags: 4 }).catch((e: unknown) => e);
			expect((err as { status: number }).status).toBe(429);
			expect(fetch).toHaveBeenCalledTimes(1);
			expect(sleep).not.toHaveBeenCalled();
		});

		it("is given up on, as a 429, after five retries", async () => {
			const { client, fetch, sleep } = clientOf(Array.from({ length: 6 }, () => limited({ "retry-after": "1" })));
			const err = await client.webhooks.editMessage("w1", "tok", "m1", { flags: 4 }).catch((e: unknown) => e);
			expect((err as { status: number }).status).toBe(429);
			expect(fetch).toHaveBeenCalledTimes(6);
			expect(sleep).toHaveBeenCalledTimes(5);
		});

		it("waits for a real timer when no sleep is passed in", async () => {
			vi.useFakeTimers();
			try {
				const fetch = vi
					.fn()
					.mockResolvedValueOnce(limited({ "retry-after": "1" }))
					.mockResolvedValueOnce(ok());
				const client = createDiscordClient({
					baseUrl: BASE,
					fetch: fetch as unknown as typeof globalThis.fetch,
				});
				const done = client.webhooks.editMessage("w1", "tok", "m1", { flags: 4 });
				await vi.advanceTimersByTimeAsync(1000);
				await done;
				expect(fetch).toHaveBeenCalledTimes(2);
			} finally {
				vi.useRealTimers();
			}
		});
	});

	it("wraps a transport failure as ProviderApiError with status 0", async () => {
		const fetch = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
		const client = createDiscordClient({ baseUrl: BASE, fetch: fetch as unknown as typeof globalThis.fetch });
		const err = await client.webhooks.editMessage("w1", "tok", "m1", { flags: 4 }).catch((e: unknown) => e);
		expect((err as { status: number }).status).toBe(0);
		expect((err as Error).message).toMatch(/PATCH \/webhooks failed/);
	});

	it("stringifies a non-Error throw in the transport-failure message", async () => {
		const fetch = vi.fn().mockRejectedValue("plain string boom");
		const client = createDiscordClient({ baseUrl: BASE, fetch: fetch as unknown as typeof globalThis.fetch });
		const err = await client.webhooks.editMessage("w1", "tok", "m1", { flags: 4 }).catch((e: unknown) => e);
		expect((err as Error).message).toMatch(/plain string boom/);
	});
});

describe("parseWebhookUrl", () => {
	it("parses id and token out of a real Discord webhook URL", () => {
		expect(parseWebhookUrl("https://discord.com/api/webhooks/123456789/abcDEF-token")).toEqual({
			id: "123456789",
			token: "abcDEF-token",
		});
	});

	it("throws on an invalid URL", () => {
		expect(() => parseWebhookUrl("https://discord.com/not-a-webhook")).toThrow(/Invalid Discord webhook URL/);
	});
});

describe("webhooks.executeAndWait and deleteMessage", () => {
	it("posts with wait=true, no mentions, no preview cards, and returns the message id", async () => {
		const { fetch, calls } = stubFetch([{ body: { id: "88", channel_id: "5" } }]);
		const client = createDiscordClient({ baseUrl: "https://d.test/api", fetch });
		expect(await client.webhooks.executeAndWait("1", "tok", "hi")).toEqual({ id: "88", channel_id: "5" });
		expect(calls[0]).toMatchObject({
			url: "https://d.test/api/webhooks/1/tok?wait=true",
			method: "POST",
			body: { content: "hi", flags: 4, allowed_mentions: { parse: [] } },
		});
	});

	it("leaves the suppress-embeds flag off when asked, and on when the option says true", async () => {
		const { fetch, calls } = stubFetch([
			{ body: { id: "1", channel_id: "5" } },
			{ body: { id: "2", channel_id: "5" } },
		]);
		const client = createDiscordClient({ baseUrl: "https://d.test/api", fetch });
		await client.webhooks.executeAndWait("1", "tok", "hi", { suppressEmbeds: false });
		await client.webhooks.executeAndWait("1", "tok", "hi", { suppressEmbeds: true });
		expect(calls[0]?.body).toMatchObject({ flags: 0 });
		expect(calls[1]?.body).toMatchObject({ flags: 4 });
	});

	it("executeAndWait: a refusal and a transport failure are ProviderApiErrors", async () => {
		const refused = createDiscordClient({ fetch: stubFetch([{ status: 404 }]).fetch });
		await expect(refused.webhooks.executeAndWait("1", "t", "x")).rejects.toMatchObject({ status: 404 });
		const down = createDiscordClient({ fetch: (() => Promise.reject(new Error("offline"))) as typeof fetch });
		await expect(down.webhooks.executeAndWait("1", "t", "x")).rejects.toMatchObject({ status: 0 });
		const odd = createDiscordClient({ fetch: (() => Promise.reject("nope")) as typeof fetch });
		await expect(odd.webhooks.executeAndWait("1", "t", "x")).rejects.toMatchObject({ status: 0 });
	});

	it("deleteMessage: DELETE, 404 counts as done, other failures throw", async () => {
		const { fetch, calls } = stubFetch([{ status: 204 }, { status: 404 }, { status: 403 }]);
		const client = createDiscordClient({ baseUrl: "https://d.test/api", fetch });
		await client.webhooks.deleteMessage("1", "tok", "88");
		await client.webhooks.deleteMessage("1", "tok", "88");
		await expect(client.webhooks.deleteMessage("1", "tok", "88")).rejects.toMatchObject({ status: 403 });
		expect(calls[0]).toMatchObject({ url: "https://d.test/api/webhooks/1/tok/messages/88", method: "DELETE" });
	});

	it("deleteMessage: a transport failure is a ProviderApiError", async () => {
		const down = createDiscordClient({ fetch: (() => Promise.reject(new Error("offline"))) as typeof fetch });
		await expect(down.webhooks.deleteMessage("1", "t", "9")).rejects.toMatchObject({ status: 0 });
		const odd = createDiscordClient({ fetch: (() => Promise.reject("nope")) as typeof fetch });
		await expect(odd.webhooks.deleteMessage("1", "t", "9")).rejects.toMatchObject({ status: 0 });
	});
});

describe("createDiscordClient defaults", () => {
	it("uses the global fetch when none is injected", async () => {
		const { fetch, calls } = stubFetch([{ body: { id: "1", name: "n" } }]);
		vi.stubGlobal("fetch", fetch);
		await createDiscordClient().webhooks.get("1", "tok");
		vi.unstubAllGlobals();
		expect(calls[0]?.url).toBe("https://discord.com/api/v10/webhooks/1/tok");
	});
});
