/** A point on the map, in degrees. */
export interface LatLng {
	/** Latitude, from -90 to 90. */
	lat: number;
	/** Longitude, from -180 to 180. */
	lng: number;
}

/** One place a maps provider found. */
export interface GeocodeResult {
	/** A short name for the place. */
	name: string;
	/** The full, human-readable address. */
	address: string;
	/** Where the place is. */
	coordinates: LatLng;
}

/**
 * What a maps provider offers. Nominatim implements it here (`createNominatimAdapter`); another provider (Mapbox,
 * Google) is a second implementation of the same type, so a caller does not change when the provider does.
 * A failed request rejects with a `ProviderApiError` carrying the HTTP `status` (`0` when no response came back).
 */
export interface MapsAdapter {
	/** The place at `coords`, or `null` when the provider knows of none there. */
	reverseGeocode(coords: LatLng): Promise<GeocodeResult | null>;
	/** The places that match a free-text `query`, best first; empty when none match. */
	search(query: string): Promise<GeocodeResult[]>;
}
