import { type IGeolocationCoordinates, location } from "@theholocron/location-utils";
import * as React from "react";

import { useStorage } from "../storage/index";
import type { TLocation } from "./location";
import { isFallbackLocation, isFreshLocation } from "./location.utils";

const STORAGE_KEY = "user.location";

/**
 * Looks up the user's position once, using a cached one while it is fresh. A failed lookup is logged and leaves the
 * position `null`. It needs a `Storage.Provider` above it.
 *
 * @returns The position (or `null`) and whether it is still loading.
 */
export function useCurrentLocation(): TLocation {
	const [isLoading, setIsLoading] = React.useState<boolean>(true);
	const [userLocation, setUserLocation] = React.useState<IGeolocationCoordinates | null>(null);
	const storage = useStorage();

	React.useEffect(() => {
		let isCancelled = false;
		const now = Date.now();

		const fetchLocation = async () => {
			const cachedData = storage.getFrom(STORAGE_KEY);
			if (isFreshLocation(cachedData, now)) {
				setUserLocation(cachedData.coords);
				setIsLoading(false);
				return;
			}

			try {
				const coords = await location.getCurrent();
				// A failed lookup resolves to a stand-in: it is no position, and caching it would stop the next try.
				if (isCancelled || isFallbackLocation(coords)) return;
				setUserLocation(coords);
				storage.sendTo(STORAGE_KEY, { coords, timestamp: now });
			} catch (error) {
				console.error("Failed to fetch location:", error);
			} finally {
				if (!isCancelled) setIsLoading(false);
			}
		};

		void fetchLocation();

		return () => {
			isCancelled = true;
		};
	}, [storage]);

	const value = React.useMemo(() => ({ location: userLocation, isLoading }), [userLocation, isLoading]);

	return value;
}
