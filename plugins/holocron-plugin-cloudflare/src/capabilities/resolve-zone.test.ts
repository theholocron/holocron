import { ProviderApiError } from "@theholocron/cli";
import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { cfOk } from "../helpers.js";
import { createCloudflareClient } from "../rest.js";
import { resolveZone } from "./resolve-zone.js";

const BASE = "https://cf.test/client/v4";

function makeLookup(responses: Parameters<typeof stubFetch>[0]) {
	const { fetch, calls } = stubFetch(responses);
	const client = createCloudflareClient({ token: "cf-tok", baseUrl: BASE, fetch, retryDelayMs: 0 });
	const cache = new Map<string, string>();
	return { find: (domain: string) => resolveZone(() => client, cache, domain), cache, calls };
}

/** What `resolveZone` rejects with, so a test can read both the message and the status of one call. */
async function failure(find: () => Promise<string>): Promise<ProviderApiError> {
	const err = await find().catch((e: unknown) => e);
	expect(err).toBeInstanceOf(ProviderApiError);
	return err as ProviderApiError;
}

const zone = (name: string, id = `id-of-${name}`) => ({ id, name, status: "active" });
const names = (count: number) =>
	Array.from({ length: count }, (_, i) => zone(`zone-${String(i + 1).padStart(2, "0")}.dev`));

describe("resolveZone — finding the zone", () => {
	it("returns the id of the zone named by the full domain", async () => {
		const { find, calls } = makeLookup([cfOk([zone("example.com", "zone-abc")])]);
		expect(await find("example.com")).toBe("zone-abc");
		expect(calls).toHaveLength(1);
	});

	it("walks from the full domain up to the apex", async () => {
		const { find, calls } = makeLookup([cfOk([]), cfOk([]), cfOk([zone("example.com", "zone-abc")])]);
		expect(await find("api.staging.example.com")).toBe("zone-abc");
		expect(calls.map((c) => new URL(c.url).searchParams.get("name"))).toEqual([
			"api.staging.example.com",
			"staging.example.com",
			"example.com",
		]);
	});

	it("remembers the id, so a second lookup of the same domain sends nothing", async () => {
		const { find, cache, calls } = makeLookup([cfOk([zone("example.com", "zone-abc")])]);
		await find("www.example.com");
		await find("www.example.com");
		expect(calls).toHaveLength(1);
		expect(cache.get("www.example.com")).toBe("zone-abc");
	});

	it("does not list the zones of the token when a zone is found", async () => {
		const { find, calls } = makeLookup([cfOk([zone("example.com")])]);
		await find("example.com");
		expect(calls.map((c) => new URL(c.url).searchParams.get("name"))).toEqual(["example.com"]);
	});
});

describe("resolveZone — no zone matches", () => {
	it("names the one zone the token sees, and says a token scoped to other zones cannot manage the domain (#3391)", async () => {
		const { find, calls } = makeLookup([cfOk([]), cfOk([zone("rando-id.dev")])]);
		const err = await failure(() => find("rando.id"));
		expect(err.message).toBe(
			"No Cloudflare zone found for domain: rando.id; this token sees 1 zone: rando-id.dev (a token scoped to other zones cannot manage this domain)"
		);
		expect(err.status).toBe(404);
		// The one candidate for a two-label domain, then the listing of what the token sees.
		expect(calls.map((c) => new URL(c.url).searchParams.get("name"))).toEqual(["rando.id", null]);
	});

	it("keeps the message's start, the status and the class the callers saw before", async () => {
		const { find } = makeLookup([cfOk([]), cfOk([]), cfOk([zone("rando-id.dev")])]);
		const err = await failure(() => find("clerk.rando.id"));
		expect(err.message.startsWith("No Cloudflare zone found for domain: clerk.rando.id")).toBe(true);
		expect(err.status).toBe(404);
		expect(err.details).toBeUndefined();
	});

	it("lists several zones in alphabetical order", async () => {
		const { find } = makeLookup([cfOk([]), cfOk([zone("zeta.dev"), zone("alpha.dev"), zone("mid.dev")])]);
		const err = await failure(() => find("rando.id"));
		expect(err.message).toBe(
			"No Cloudflare zone found for domain: rando.id; this token sees 3 zones: alpha.dev, mid.dev, zeta.dev (a token scoped to other zones cannot manage this domain)"
		);
	});

	it("says the token sees no zones at all, and that it may lack Zone:Read", async () => {
		const { find } = makeLookup([cfOk([]), cfOk([])]);
		const err = await failure(() => find("rando.id"));
		expect(err.message).toBe(
			"No Cloudflare zone found for domain: rando.id; this token sees no zones at all (it may lack Zone:Read)"
		);
		expect(err.status).toBe(404);
	});

	it("lists all ten zones when the token sees exactly ten, with no 'more'", async () => {
		const { find } = makeLookup([cfOk([]), cfOk(names(10))]);
		const err = await failure(() => find("rando.id"));
		expect(err.message).toContain("this token sees 10 zones: zone-01.dev, zone-02.dev,");
		expect(err.message).toContain("zone-10.dev (a token");
		expect(err.message).not.toContain("more");
	});

	it("lists the first ten zones and counts the rest when the token sees more", async () => {
		const { find } = makeLookup([cfOk([]), cfOk(names(13))]);
		const err = await failure(() => find("rando.id"));
		expect(err.message).toBe(
			"No Cloudflare zone found for domain: rando.id; this token sees 13 zones: " +
				"zone-01.dev, zone-02.dev, zone-03.dev, zone-04.dev, zone-05.dev, zone-06.dev, zone-07.dev, zone-08.dev, zone-09.dev, zone-10.dev " +
				"and 3 more (a token scoped to other zones cannot manage this domain)"
		);
		expect(err.message).not.toContain("zone-11.dev");
	});

	it("never puts a zone id in the message", async () => {
		const { find } = makeLookup([
			cfOk([]),
			cfOk([zone("rando-id.dev", "9f2c1d0e-secret-zone-id"), zone("other.dev", "0a1b2c3d-secret-zone-id")]),
		]);
		const err = await failure(() => find("rando.id"));
		expect(err.message).not.toContain("secret-zone-id");
		expect(String(err.details ?? "")).not.toContain("secret-zone-id");
	});

	it("looks the token's zones up once, after every candidate came back empty", async () => {
		const { find, calls } = makeLookup([cfOk([]), cfOk([]), cfOk([]), cfOk([zone("rando-id.dev")])]);
		await failure(() => find("a.b.rando.id"));
		expect(calls.map((c) => new URL(c.url).searchParams.get("name"))).toEqual([
			"a.b.rando.id",
			"b.rando.id",
			"rando.id",
			null,
		]);
	});

	it("does not remember a miss: the next call looks again", async () => {
		const { find, calls } = makeLookup([cfOk([]), cfOk([]), cfOk([zone("rando.id", "zone-1")])]);
		await failure(() => find("rando.id"));
		expect(await find("rando.id")).toBe("zone-1");
		expect(calls).toHaveLength(3);
	});

	it("asks for no zone at all for a domain with a single label, then lists what the token sees", async () => {
		const { find, calls } = makeLookup([cfOk([zone("rando-id.dev")])]);
		const err = await failure(() => find("localhost"));
		expect(err.message).toContain(
			"No Cloudflare zone found for domain: localhost; this token sees 1 zone: rando-id.dev"
		);
		expect(calls).toHaveLength(1);
	});
});

describe("resolveZone — the listing of the token's zones fails", () => {
	const denied = { status: 403, body: { success: false, errors: [], result: null } };

	it("keeps the original message and status when the listing is refused", async () => {
		const { find } = makeLookup([cfOk([]), denied]);
		const err = await failure(() => find("rando.id"));
		expect(err.message).toBe("No Cloudflare zone found for domain: rando.id");
		expect(err.status).toBe(404);
	});

	it("keeps the original message when the listing keeps answering 500", async () => {
		const { find, calls } = makeLookup([
			cfOk([]),
			{ status: 500, text: "internal error" },
			{ status: 500, text: "internal error" },
			{ status: 500, text: "internal error" },
		]);
		const err = await failure(() => find("rando.id"));
		expect(err.message).toBe("No Cloudflare zone found for domain: rando.id");
		expect(err.status).toBe(404);
		expect(calls).toHaveLength(4);
	});

	it("keeps the original message when the listing comes back malformed", async () => {
		const { find } = makeLookup([cfOk([]), { status: 200, body: {} }]);
		const err = await failure(() => find("rando.id"));
		expect(err.message).toBe("No Cloudflare zone found for domain: rando.id");
		expect(err.status).toBe(404);
	});

	it("keeps the original message when there is no client to ask (no token)", async () => {
		const err = await failure(() =>
			resolveZone(
				() => {
					throw new Error("no token");
				},
				new Map(),
				"localhost"
			)
		);
		expect(err.message).toBe("No Cloudflare zone found for domain: localhost");
		expect(err.status).toBe(404);
	});

	it("does not hide an error of the zone lookup itself: a refused lookup is what the caller sees", async () => {
		const { find } = makeLookup([denied]);
		const err = await failure(() => find("rando.id"));
		expect(err.message).toContain("403");
		expect(err.status).toBe(403);
	});
});
