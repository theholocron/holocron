import { act, render, screen } from "@testing-library/react";
import { location as locationUtils } from "@theholocron/location-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import Storage from "../storage/index";
import Location, { useLocation } from "./index";

const coords = { accuracy: 5, latitude: 1, longitude: 2 };

function Show() {
	const { isLoading, location } = useLocation();

	return (
		<p data-testid="location">
			{isLoading ? "loading" : location ? `${location.latitude},${location.longitude}` : "none"}
		</p>
	);
}

function renderLocation() {
	return render(
		<Storage.Provider conf={{ id: "app", name: "App" }}>
			<Location.Provider>
				<Show />
			</Location.Provider>
		</Storage.Provider>
	);
}

describe("Location", () => {
	beforeEach(() => {
		window.sessionStorage.clear();
		vi.restoreAllMocks();
	});

	it("shows the position the browser reports", async () => {
		const getCurrent = vi.spyOn(locationUtils, "getCurrent").mockResolvedValue(coords);
		renderLocation();
		expect(screen.getByTestId("location")).toHaveTextContent("loading");

		expect(await screen.findByText("1,2")).toBeInTheDocument();
		expect(getCurrent).toHaveBeenCalledTimes(1);
	});

	it("logs a failed lookup and shows no position", async () => {
		vi.spyOn(locationUtils, "getCurrent").mockRejectedValue(new Error("no"));
		const error = vi.spyOn(console, "error").mockImplementation(() => {});
		renderLocation();

		expect(await screen.findByText("none")).toBeInTheDocument();
		expect(error).toHaveBeenCalled();
	});

	it("ignores a position that arrives after it unmounted", async () => {
		let resolve: (value: typeof coords) => void = () => {};
		vi.spyOn(locationUtils, "getCurrent").mockReturnValue(new Promise((done) => (resolve = done)));
		const { unmount } = renderLocation();

		unmount();
		await act(async () => resolve(coords));

		expect(window.sessionStorage.getItem("@theholocron")).not.toContain("user");
	});

	it("throws outside the provider", () => {
		vi.spyOn(console, "error").mockImplementation(() => {});

		expect(() => render(<Show />)).toThrow("useLocation must be used within a Location.Provider!");
	});
});
