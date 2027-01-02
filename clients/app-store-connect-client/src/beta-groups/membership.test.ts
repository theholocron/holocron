import { describe, expect, it } from "vitest";

import { clientWith } from "../test-helpers.js";

describe("betaGroups.hasBuild", () => {
	it("reads every page for the exact build ID", async () => {
		const { client, calls } = clientWith([
			{
				body: {
					data: [{ id: "other" }],
					links: { next: "https://api.appstoreconnect.apple.com/v1/betaGroups/g/builds?cursor=2" },
				},
			},
			{ body: { data: [{ id: "expected" }] } },
		]);
		expect(await client.betaGroups.hasBuild("g/with/slash", "expected")).toBe(true);
		const first = new URL(calls[0]!.url);
		expect(first.pathname).toBe("/v1/betaGroups/g%2Fwith%2Fslash/builds");
		expect(Object.fromEntries(first.searchParams)).toEqual({ "fields[builds]": "version", limit: "200" });
		expect(calls.map((call) => call.method)).toEqual(["GET", "GET"]);
		const empty = clientWith([{ body: { data: [{ id: "expected-other" }] } }]);
		expect(await empty.client.betaGroups.hasBuild("g", "expected")).toBe(false);
	});
});
