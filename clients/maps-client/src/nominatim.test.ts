import { stubFetch } from "@theholocron/http-client/testing";
import { describe, expect, it } from "vitest";

import { createNominatimAdapter, ProviderApiError } from "./index.js";

const USER_AGENT = "test-app/1.0 (https://test.example)";

const adapter = (fetch: typeof globalThis.fetch) => createNominatimAdapter({ userAgent: USER_AGENT, fetch });

describe("createNominatimAdapter", () => {
	it("requires a user agent", () => {
		expect(() => createNominatimAdapter({ userAgent: "  " })).toThrow(/userAgent/);
	});

	it("sends the configured User-Agent and no Authorization header", async () => {
		const { fetch, calls } = stubFetch([{ body: { display_name: "x" } }]);
		await adapter(fetch).reverseGeocode({ lat: 0, lng: 0 });
		const names = Object.keys(calls[0]!.headers).map((h) => h.toLowerCase());
		expect(calls[0]!.headers["user-agent"]).toBe(USER_AGENT);
		expect(names).not.toContain("authorization");
	});

	it("uses the public instance by default and a custom base URL when given", async () => {
		const first = stubFetch([{ body: [] }]);
		await adapter(first.fetch).search("a");
		expect(first.calls[0]!.url.startsWith("https://nominatim.openstreetmap.org/search?")).toBe(true);

		const second = stubFetch([{ body: [] }]);
		await createNominatimAdapter({
			userAgent: USER_AGENT,
			baseUrl: "https://geo.example/",
			fetch: second.fetch,
		}).search("a");
		expect(second.calls[0]!.url.startsWith("https://geo.example/search?")).toBe(true);
	});

	describe("reverseGeocode", () => {
		it("returns a GeocodeResult", async () => {
			const { fetch } = stubFetch([{ body: { display_name: "123 Main St, Springfield, IL", name: "Main St" } }]);
			expect(await adapter(fetch).reverseGeocode({ lat: 39.78, lng: -89.65 })).toEqual({
				name: "Main St",
				address: "123 Main St, Springfield, IL",
				coordinates: { lat: 39.78, lng: -89.65 },
			});
		});

		it("passes lat, lon and format to /reverse", async () => {
			const { fetch, calls } = stubFetch([{ body: { display_name: "x" } }]);
			await adapter(fetch).reverseGeocode({ lat: 40.71, lng: -74.01 });
			const url = new URL(calls[0]!.url);
			expect(url.pathname).toBe("/reverse");
			expect(url.searchParams.get("lat")).toBe("40.71");
			expect(url.searchParams.get("lon")).toBe("-74.01");
			expect(url.searchParams.get("format")).toBe("json");
		});

		it("returns null when display_name is missing", async () => {
			const { fetch } = stubFetch([{ body: {} }]);
			expect(await adapter(fetch).reverseGeocode({ lat: 0, lng: 0 })).toBeNull();
		});

		it("falls back to display_name when name is missing", async () => {
			const { fetch } = stubFetch([{ body: { display_name: "Full Address" } }]);
			expect(await adapter(fetch).reverseGeocode({ lat: 1, lng: 2 })).toEqual({
				name: "Full Address",
				address: "Full Address",
				coordinates: { lat: 1, lng: 2 },
			});
		});

		it("rejects with a ProviderApiError carrying the status on a failed response", async () => {
			const { fetch } = stubFetch([{ status: 429, body: {} }]);
			const err = await adapter(fetch)
				.reverseGeocode({ lat: 0, lng: 0 })
				.catch((e: unknown) => e);
			expect(err).toBeInstanceOf(ProviderApiError);
			expect(err).toMatchObject({ status: 429 });
		});

		it("rejects with status 0 when no response came back", async () => {
			const failing = (async () => {
				throw new TypeError("network down");
			}) as unknown as typeof globalThis.fetch;
			await expect(adapter(failing).reverseGeocode({ lat: 0, lng: 0 })).rejects.toMatchObject({
				name: "ProviderApiError",
				status: 0,
			});
		});
	});

	describe("search", () => {
		it("returns the matches, parsing lat and lon into numbers", async () => {
			const { fetch } = stubFetch([
				{
					body: [
						{ display_name: "Place A", lat: "40.71", lon: "-74.01" },
						{ display_name: "Place B", lat: "34.05", lon: "-118.24" },
					],
				},
			]);
			expect(await adapter(fetch).search("coffee shop")).toEqual([
				{ name: "Place A", address: "Place A", coordinates: { lat: 40.71, lng: -74.01 } },
				{ name: "Place B", address: "Place B", coordinates: { lat: 34.05, lng: -118.24 } },
			]);
		});

		it("sends the query to /search, encoded", async () => {
			const { fetch, calls } = stubFetch([{ body: [] }]);
			await adapter(fetch).search("café & bar");
			const url = new URL(calls[0]!.url);
			expect(url.pathname).toBe("/search");
			expect(url.searchParams.get("q")).toBe("café & bar");
			expect(url.searchParams.get("format")).toBe("json");
		});

		it("returns an empty array when nothing matches", async () => {
			const { fetch } = stubFetch([{ body: [] }]);
			expect(await adapter(fetch).search("nowhere")).toEqual([]);
		});

		it("rejects with a ProviderApiError carrying the status on a failed response", async () => {
			const { fetch } = stubFetch([{ status: 404, body: {} }]);
			await expect(adapter(fetch).search("x")).rejects.toMatchObject({ name: "ProviderApiError", status: 404 });
		});
	});
});
