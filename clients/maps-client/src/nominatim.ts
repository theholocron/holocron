import { createRestClient } from "@theholocron/http-client";
import type { ErrorSink, Logger } from "@theholocron/observability/core";

import type { GeocodeResult, LatLng, MapsAdapter } from "./adapter.js";

/** Options for `createNominatimAdapter`. */
export interface NominatimOptions {
	/**
	 * The `User-Agent` sent with every request. Nominatim's usage policy requires one that names the application
	 * (for example `my-app/1.0 (https://my-app.example)`) and blocks the generic ones of an HTTP library.
	 */
	userAgent: string;
	/** Override base URL, for a self-hosted Nominatim or a test. Defaults to https://nominatim.openstreetmap.org. */
	baseUrl?: string;
	/** Override fetch for testing. Defaults to globalThis.fetch. */
	fetch?: typeof fetch;
	/** Structured logger for request/response diagnostics. Defaults to a no-op. */
	logger?: Logger;
	/** Reports transport failures and unexpected 5xx. Defaults to a no-op. */
	errors?: ErrorSink;
}

interface ReverseResponse {
	display_name?: string;
	name?: string;
}

interface SearchResponseItem {
	display_name: string;
	lat: string;
	lon: string;
}

/**
 * Creates a `MapsAdapter` over Nominatim (OpenStreetMap geocoding). The public instance has strict rate limits (about
 * one request a second) and is not meant for production traffic: point `baseUrl` at a self-hosted instance for that.
 */
export function createNominatimAdapter(opts: NominatimOptions): MapsAdapter {
	if (!opts.userAgent.trim()) {
		throw new Error("createNominatimAdapter: userAgent is required by Nominatim's usage policy");
	}

	// Nominatim is open: it takes no token, only a User-Agent. `createRestClient` always sends its `token` in one
	// header and has no way to leave the credential out, so the apikey scheme with the header named `user-agent` is
	// how the User-Agent goes out without an `Authorization` header reaching a public service.
	const rest = createRestClient({
		baseUrl: opts.baseUrl ?? "https://nominatim.openstreetmap.org",
		token: opts.userAgent,
		tokenScheme: "apikey",
		apiKeyHeader: "user-agent",
		vendor: "Nominatim",
		fetch: opts.fetch,
		logger: opts.logger,
		errors: opts.errors,
	});

	return {
		async reverseGeocode({ lat, lng }: LatLng): Promise<GeocodeResult | null> {
			const data = await rest.request<ReverseResponse>("/reverse", {
				query: { format: "json", lat: String(lat), lon: String(lng) },
			});
			if (!data.display_name) return null;
			return { name: data.name ?? data.display_name, address: data.display_name, coordinates: { lat, lng } };
		},
		async search(query: string): Promise<GeocodeResult[]> {
			const data = await rest.request<SearchResponseItem[]>("/search", { query: { format: "json", q: query } });
			return data.map((d) => ({
				name: d.display_name,
				address: d.display_name,
				coordinates: { lat: parseFloat(d.lat), lng: parseFloat(d.lon) },
			}));
		},
	};
}
