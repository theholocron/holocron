import type { IGeolocationCoordinates } from "@theholocron/location-utils";

/** A position as it is cached in the session store. */
export type CachedLocation = {
	/** The position. */
	coords: IGeolocationCoordinates;
	/** When it was read, in milliseconds since the epoch. */
	timestamp: number;
};

/** How long in milliseconds a cached position is used. */
export const LOCATION_MAXIMUM_AGE = 1000 * 60 * 15; // 15 minutes

/**
 * Whether a position is the stand-in `location.getCurrent()` resolves to when permission is denied or the lookup fails:
 * all zeros, accuracy included, which no real reading has.
 *
 * @param coords - The position to look at.
 */
export function isFallbackLocation(coords: IGeolocationCoordinates): boolean {
	return coords.accuracy === 0 && coords.latitude === 0 && coords.longitude === 0;
}

/**
 * Whether a stored value is a cached position that is still fresh.
 *
 * @param data - What the store holds.
 * @param now - The current time in milliseconds since the epoch.
 */
export function isFreshLocation(data: unknown, now: number): data is CachedLocation {
	return (
		typeof data === "object" &&
		data !== null &&
		typeof (data as CachedLocation).timestamp === "number" &&
		typeof (data as CachedLocation).coords === "object" &&
		!isFallbackLocation((data as CachedLocation).coords) &&
		now - (data as CachedLocation).timestamp < LOCATION_MAXIMUM_AGE
	);
}
