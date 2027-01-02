import { createRestClient } from "@theholocron/http-client";
import { describe, expect, it } from "vitest";

import { listAll, nextPath, scanList } from "./jsonapi.js";
import { clientWith, stubFetch, T0 } from "./test-helpers.js";

const BASE = "https://api.appstoreconnect.apple.com";

describe("nextPath", () => {
	it("gives the path and query of a link on the API's own host", () => {
		expect(nextPath(`${BASE}/v1/builds?cursor=abc&limit=50`, BASE)).toBe("/v1/builds?cursor=abc&limit=50");
	});

	it("never follows a link to another host, another scheme or another port, so the token goes only to Apple", () => {
		expect(nextPath("https://evil.example/v1/builds?cursor=abc", BASE)).toBeUndefined();
		expect(nextPath("http://api.appstoreconnect.apple.com/v1/builds", BASE)).toBeUndefined();
		expect(nextPath("https://api.appstoreconnect.apple.com:8443/v1/builds", BASE)).toBeUndefined();
		expect(nextPath("https://api.appstoreconnect.apple.com.evil.example/v1", BASE)).toBeUndefined();
	});

	it("gives nothing for no link, text that is no address and a base that is no address", () => {
		expect(nextPath(undefined, BASE)).toBeUndefined();
		expect(nextPath("not an address", BASE)).toBeUndefined();
		expect(nextPath(`${BASE}/v1/builds`, "not an address")).toBeUndefined();
	});
});

describe("listAll", () => {
	const rest = (responses: Parameters<typeof stubFetch>[0]) => {
		const { fetch, calls } = stubFetch(responses);
		return { rest: createRestClient({ baseUrl: BASE, token: "t", fetch }), calls };
	};

	it("reads every page by following links.next and joins the resources", async () => {
		const { rest: client, calls } = rest([
			{ body: { data: [{ id: "1" }, { id: "2" }], links: { next: `${BASE}/v1/builds?cursor=p2` } } },
			{ body: { data: [{ id: "3" }] } },
		]);
		expect(await listAll<{ id: string }>(client, "/v1/builds", { limit: "2" })).toEqual([
			{ id: "1" },
			{ id: "2" },
			{ id: "3" },
		]);
		expect(calls.map((call) => call.url)).toEqual([`${BASE}/v1/builds?limit=2`, `${BASE}/v1/builds?cursor=p2`]);
	});

	it("refuses an incomplete list with an unsafe or malformed link and never follows it", async () => {
		for (const next of ["https://evil.example/v1/builds?cursor=p2", "not a URL"]) {
			const { rest: client, calls } = rest([{ body: { data: [{ id: "1" }], links: { next } } }]);
			await expect(listAll(client, "/v1/builds")).rejects.toMatchObject({ name: "IncompleteAscListError" });
			expect(calls).toHaveLength(1);
		}
	});

	it("stops after the most pages it was told, so a link that loops cannot run for ever", async () => {
		const page = { body: { data: [{ id: "x" }], links: { next: `${BASE}/v1/builds?cursor=again` } } };
		const { rest: client, calls } = rest(Array.from({ length: 10 }, () => page));
		await expect(listAll(client, "/v1/builds", {}, 3)).rejects.toMatchObject({ name: "IncompleteAscListError" });
		expect(calls).toHaveLength(3);
	});

	it("accepts a complete twentieth page but refuses a continuation after the cap", async () => {
		const pages = Array.from({ length: 20 }, (_, index) => ({
			body: {
				data: [{ id: String(index + 1) }],
				links: { next: index === 19 ? null : `${BASE}/v1/builds?cursor=${index + 2}` },
			},
		}));
		const complete = rest(pages);
		expect(await listAll(complete.rest, "/v1/builds")).toHaveLength(20);
		expect(complete.calls).toHaveLength(20);
		const incomplete = rest([
			...pages.slice(0, -1),
			{ body: { data: [{ id: "20" }], links: { next: `${BASE}/v1/builds?cursor=21` } } },
		]);
		await expect(listAll(incomplete.rest, "/v1/builds")).rejects.toThrow("pagination limit reached");
		expect(incomplete.calls).toHaveLength(20);
	});

	it("permits an explicit empty list but refuses a missing or malformed data array", async () => {
		expect(await listAll(rest([{ body: { data: [] } }]).rest, "/v1/builds")).toEqual([]);
		for (const body of [{}, { data: null }, { data: {} }, { data: "SECRET_RESPONSE" }]) {
			const { rest: client, calls } = rest([{ body }]);
			await expect(listAll(client, "/v1/builds")).rejects.toMatchObject({
				name: "IncompleteAscListError",
				message: "App Store Connect returned a page without a resource list",
			});
			expect(calls).toHaveLength(1);
		}
		const absent = rest([{ text: "null" }]);
		await expect(listAll(absent.rest, "/v1/builds")).rejects.toMatchObject({ name: "IncompleteAscListError" });
	});

	it("refuses a missing list on a later page instead of returning partial resources", async () => {
		const { rest: client, calls } = rest([
			{ body: { data: [{ id: "1" }], links: { next: `${BASE}/v1/builds?cursor=p2` } } },
			{ body: { links: { next: `${BASE}/v1/builds?cursor=p3` } } },
		]);
		await expect(listAll(client, "/v1/builds")).rejects.toMatchObject({ name: "IncompleteAscListError" });
		expect(calls).toHaveLength(2);
	});

	it("signs a new token for the second page when the first ended in between", async () => {
		// The first token is signed at T0; every later look at the clock is 20 minutes on, so page two finds it ended.
		let reads = 0;
		const { client, calls } = clientWith(
			[
				{
					body: {
						data: [{ id: "b1", attributes: { version: "1" } }],
						links: { next: `${BASE}/v1/builds?cursor=p2` },
					},
				},
				{ body: { data: [{ id: "b2", attributes: { version: "2" } }] } },
			],
			{ now: () => (reads++ < 1 ? T0 : T0 + 20 * 60 * 1000) }
		);
		const builds = await client.builds.list("app-1");
		expect(builds.map((build) => build.id)).toEqual(["b1", "b2"]);
		expect(calls[1]!.headers.authorization).not.toBe(calls[0]!.headers.authorization);
	});
});

describe("scanList", () => {
	it("fails closed on an unsafe continuation or malformed late page", async () => {
		for (const pages of [
			[{ body: { data: [], links: { next: "https://other.example/x" } } }],
			[
				{ body: { data: [], links: { next: `${BASE}/v1/builds?cursor=2` } } },
				{ body: { data: null } },
			],
		]) {
			const { fetch, calls } = stubFetch(pages);
			const rest = createRestClient({ baseUrl: BASE, token: "t", fetch });
			await expect(scanList(rest, "/v1/builds", {}, () => false)).rejects.toMatchObject({
				name: "IncompleteAscListError",
			});
			expect(calls).toHaveLength(pages.length);
		}
	});

	it("detects a repeated continuation even with query parameters reordered", async () => {
		const { fetch, calls } = stubFetch([
			{ body: { data: [], links: { next: `${BASE}/v1/builds?cursor=2&limit=50` } } },
			{ body: { data: [], links: { next: `${BASE}/v1/builds?limit=50&cursor=2` } } },
		]);
		const rest = createRestClient({ baseUrl: BASE, token: "t", fetch });
		await expect(scanList(rest, "/v1/builds", { limit: "50" }, () => false)).rejects.toThrow(
			"repeated pagination link"
		);
		expect(calls.map((call) => call.url)).toEqual([
			`${BASE}/v1/builds?limit=50`,
			`${BASE}/v1/builds?cursor=2&limit=50`,
		]);
	});

	it("aborts a stalled continuation at the scan deadline rather than leaving its request running", async () => {
		let calls = 0;
		const signals: (AbortSignal | null | undefined)[] = [];
		const rest = createRestClient({
			baseUrl: BASE,
			token: "t",
			fetch: async (_input, init) => {
				if (calls++ === 0) return Response.json({ data: [], links: { next: `${BASE}/v1/builds?cursor=2` } });
				return new Promise<Response>((_resolve, reject) => {
					const signal = init?.signal;
					signals.push(signal);
					if (!signal) {
						reject(new Error("No deadline signal"));
						return;
					}
					signal.addEventListener("abort", () => reject(signal.reason), { once: true });
				});
			},
		});
		await expect(scanList(rest, "/v1/builds", {}, () => false, 250)).rejects.toMatchObject({ name: "AbortError" });
		expect(calls).toBe(2);
		expect(signals[0]?.aborted).toBe(true);
	});
});
