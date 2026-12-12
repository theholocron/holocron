import type { IGeolocationCoordinates } from "@theholocron/location-utils";
import * as React from "react";

import type { WithChildren } from "../type";
import { useCurrentLocation } from "./use-current-location";

/** The user's location a {@link Provider} shares. */
export type TLocation = {
	/** The user's position, or `null` until it is known (or when the lookup fails). */
	location: IGeolocationCoordinates | null;
	/** Whether the position is still being looked up. */
	isLoading: boolean;
};

const Context = React.createContext<TLocation | undefined>(undefined);
Context.displayName = "@theholocron/bootstrap-component/Location";

/**
 * Looks up the user's position once and shares it. A position is cached in session storage for 15 minutes,
 * so a reload inside that time does not ask the browser again. A failed lookup is logged and leaves `location`
 * `null`. It needs a `Storage.Provider` above it. Read it with {@link useLocation}.
 *
 * The browser asks the user for permission, so offer the application's content without a position as well.
 *
 * Accessibility: it renders only its children and adds no markup, so it changes nothing for assistive technology. The
 * browser asks for permission, so the page must work when it is refused.
 *
 * @example
 * ```tsx
 * <Location.Provider>
 *   <App />
 * </Location.Provider>
 * ```
 */
export function Provider(props: WithChildren) {
	const value = useCurrentLocation();

	return <Context value={value}>{props.children}</Context>;
}
Provider.displayName = "@theholocron/bootstrap-component/Location";

/**
 * Reads the user's location.
 *
 * @returns The position (or `null`) and whether it is still loading.
 * @throws When called outside a `Location.Provider`.
 */
export function useLocation(): TLocation {
	const context = React.use(Context);

	if (context === undefined) {
		throw new Error("useLocation must be used within a Location.Provider!");
	}

	return context;
}
