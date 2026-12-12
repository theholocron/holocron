import * as React from "react";

import Location, { useLocation } from "./index";

export function TestComponent() {
	const { location, isLoading } = useLocation();

	if (isLoading) return <div data-testid="loading">Loading...</div>;

	if (location) {
		return (
			<div data-testid="location">
				<p>Latitude: {location.latitude}</p>
				<p>Longitude: {location.longitude}</p>
				<p>Accuracy: {location.accuracy} meters</p>
			</div>
		);
	}

	return <div data-testid="no-location">No location available</div>;
}

/** Mounts the location provider again each time the button is pressed. */
export function Remount() {
	const [mounts, setMounts] = React.useState(1);

	return (
		<div>
			<button onClick={() => setMounts((count) => count + 1)} type="button">
				Remount
			</button>
			<Location.Provider key={mounts}>
				<TestComponent />
			</Location.Provider>
		</div>
	);
}
