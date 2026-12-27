import { createRestClient } from "@theholocron/http-client";
import { describe, expect, it } from "vitest";

import { listAll, nextPath } from "./jsonapi.js";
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

	it("stops at a link to another host and does not send it a request", async () => {
		const { rest: client, calls } = rest([
			{ body: { data: [{ id: "1" }], links: { next: "https://evil.example/v1/builds?cursor=p2" } } },
		]);
		expect(await listAll(client, "/v1/builds")).toEqual([{ id: "1" }]);
		expect(calls).toHaveLength(1);
	});

	it("stops after the most pages it was told, so a link that loops cannot run for ever", async () => {
		const page = { body: { data: [{ id: "x" }], links: { next: `${BASE}/v1/builds?cursor=again` } } };
		const { rest: client, calls } = rest(Array.from({ length: 10 }, () => page));
		expect(await listAll(client, "/v1/builds", {}, 3)).toHaveLength(3);
		expect(calls).toHaveLength(3);
	});

	it("reads an empty list, and a page with no data", async () => {
		expect(await listAll(rest([{ body: {} }]).rest, "/v1/builds")).toEqual([]);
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
