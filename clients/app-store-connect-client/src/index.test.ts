import { ProviderApiError } from "@theholocron/http-client";
import { describe, expect, it } from "vitest";

import { createAppStoreConnectClient } from "./index.js";
import {
	clientWith,
	decodeJwt,
	ISSUER_ID,
	KEY_ID,
	PRIVATE_KEY,
	signatureIsValid,
	stubFetch,
	T0,
} from "./test-helpers.js";

describe("createAppStoreConnectClient", () => {
	it("sends a signed bearer token to Apple's host and asks for JSON", async () => {
		const { client, calls } = clientWith([{ body: { data: [] } }]);
		await client.apps.findByBundleId("com.example.app");
		const call = calls[0]!;
		expect(call.url.startsWith("https://api.appstoreconnect.apple.com/v1/apps?")).toBe(true);
		expect(call.headers.accept).toBe("application/json");
		const jwt = call.headers.authorization!.replace(/^Bearer /, "");
		expect(decodeJwt(jwt).header).toMatchObject({ alg: "ES256", kid: KEY_ID });
		expect(decodeJwt(jwt).payload).toMatchObject({ iss: ISSUER_ID, aud: "appstoreconnect-v1" });
		expect(signatureIsValid(jwt)).toBe(true);
	});

	it("reuses the token while it is good and signs another when it is about to end", async () => {
		let now = T0;
		const { client, calls } = clientWith([{ body: { data: [] } }, { body: { data: [] } }, { body: { data: [] } }], {
			now: () => now,
		});
		await client.apps.findByBundleId("a");
		now = T0 + 5 * 60 * 1000;
		await client.apps.findByBundleId("b");
		now = T0 + 14 * 60 * 1000;
		await client.apps.findByBundleId("c");
		const [first, second, third] = calls.map((call) => call.headers.authorization);
		expect(second).toBe(first);
		expect(third).not.toBe(first);
	});

	it("forwards the operation signal to each page and aborts a stalled fetch", async () => {
		const controller = new AbortController();
		const signals: (AbortSignal | null | undefined)[] = [];
		let waiting!: () => void;
		const secondRequest = new Promise<void>((resolve) => {
			waiting = resolve;
		});
		const client = createAppStoreConnectClient({
			keyId: KEY_ID,
			issuerId: ISSUER_ID,
			privateKey: PRIVATE_KEY,
			signal: controller.signal,
			fetch: async (_input, init) => {
				signals.push(init?.signal);
				if (signals.length === 1) {
					return Response.json({
						data: [{ id: "b1", attributes: { version: "1" } }],
						links: { next: "https://api.appstoreconnect.apple.com/v1/builds?cursor=p2" },
					});
				}
				return new Promise<Response>((_resolve, reject) => {
					const signal = init?.signal;
					waiting();
					if (!signal) {
						reject(new Error("Expected the operation signal"));
						return;
					}
					signal.addEventListener("abort", () => reject(signal.reason), { once: true });
				});
			},
		});
		const request = client.builds.latestNumber("app");
		await Promise.all([
			expect(request).rejects.toMatchObject({ name: "AbortError" }),
			secondRequest.then(() => controller.abort()),
		]);
		expect(signals).toHaveLength(2);
		for (const signal of signals) {
			expect(signal?.aborted).toBe(true);
			expect(signal?.reason).toBe(controller.signal.reason);
		}
	});

	it("keeps the caller signal for operations without a separate deadline", async () => {
		const controller = new AbortController();
		let observed: AbortSignal | null | undefined;
		const client = createAppStoreConnectClient({
			keyId: KEY_ID,
			issuerId: ISSUER_ID,
			privateKey: PRIVATE_KEY,
			signal: controller.signal,
			fetch: async (_input, init) => {
				observed = init?.signal;
				return Response.json({ data: [] });
			},
		});
		await client.apps.findByBundleId("app");
		expect(observed).toBe(controller.signal);
	});

	it("can be pointed at another host for a test", async () => {
		const { fetch, calls } = stubFetch([{ body: { data: [] } }]);
		const client = createAppStoreConnectClient({
			keyId: KEY_ID,
			issuerId: ISSUER_ID,
			privateKey: PRIVATE_KEY,
			baseUrl: "https://asc.test",
			fetch,
		});
		await client.apps.findByBundleId("com.example.app");
		expect(calls[0]!.url.startsWith("https://asc.test/v1/apps?")).toBe(true);
	});

	it("puts Apple's own explanation in the error's message, and keeps the status and the raw body", async () => {
		const body = JSON.stringify({
			errors: [
				{
					status: "409",
					code: "ENTITY_ERROR",
					title: "A relationship is wrong",
					detail: "The build is not valid.",
				},
				{ title: "Second problem" },
			],
		});
		const { client } = clientWith([{ status: 409, text: body }]);
		const error = (await client.builds.get("b1").catch((e: unknown) => e)) as ProviderApiError;
		expect(error).toBeInstanceOf(ProviderApiError);
		expect(error.status).toBe(409);
		expect(error.message).toContain("→ 409");
		expect(error.message).toContain("The build is not valid.; Second problem");
		expect(error.details).toBe(body);
	});

	it("leaves an error whose body is not Apple's as it is", async () => {
		for (const text of [
			"not json",
			JSON.stringify({ errors: "x" }),
			JSON.stringify({ errors: [{ status: "500" }] }),
		]) {
			const { client } = clientWith([{ status: 500, text }]);
			const error = (await client.builds.get("b1").catch((e: unknown) => e)) as ProviderApiError;
			expect(error).toBeInstanceOf(ProviderApiError);
			expect(error.message).not.toContain(": ");
		}
	});

	it("lets an error that is not the API's through", async () => {
		const { fetch } = stubFetch([]);
		const client = createAppStoreConnectClient({
			keyId: KEY_ID,
			issuerId: ISSUER_ID,
			privateKey: "not a key",
			fetch,
		});
		await expect(client.apps.findByBundleId("x")).rejects.not.toBeInstanceOf(ProviderApiError);
	});
});

describe("a request that got no response", () => {
	it("is still the API's error, with no explanation of Apple's to add", async () => {
		const client = createAppStoreConnectClient({
			keyId: KEY_ID,
			issuerId: ISSUER_ID,
			privateKey: PRIVATE_KEY,
			fetch: (async () => {
				throw new TypeError("fetch failed");
			}) as unknown as typeof fetch,
		});
		const error = (await client.builds.get("b1").catch((e: unknown) => e)) as ProviderApiError;
		expect(error).toBeInstanceOf(ProviderApiError);
		expect(error.status).toBe(0);
		expect(error.message).toContain("fetch failed");
	});
});
