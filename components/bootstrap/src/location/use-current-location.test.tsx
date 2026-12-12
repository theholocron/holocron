import { renderHook, waitFor } from "@testing-library/react";
import { location } from "@theholocron/location-utils";
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import Storage, { useStorage } from "../storage/index";
import { useCurrentLocation } from "./use-current-location";

const wrapper = ({ children }: React.PropsWithChildren) => (
	<Storage.Provider conf={{ id: "location-hook", name: "Location hook" }}>{children}</Storage.Provider>
);

describe("useCurrentLocation", () => {
	afterEach(() => {
		vi.restoreAllMocks();
		sessionStorage.clear();
	});

	it("looks the position up and stores it", async () => {
		const coords = { latitude: 1, longitude: 2 };
		vi.spyOn(location, "getCurrent").mockResolvedValue(coords as never);

		const { result } = renderHook(() => ({ here: useCurrentLocation(), storage: useStorage() }), { wrapper });
		await waitFor(() => expect(result.current.here.isLoading).toBe(false));

		expect(result.current.here.location).toEqual(coords);
		expect(result.current.storage.getFrom("user.location")).toMatchObject({ coords });
	});

	it("uses a fresh position from the store without asking the browser", async () => {
		const coords = { latitude: 3, longitude: 4 };
		const lookup = vi.spyOn(location, "getCurrent");

		const { result } = renderHook(
			() => {
				const storage = useStorage();
				React.useState(() => storage.sendTo("user.location", { coords, timestamp: Date.now() }));
				return useCurrentLocation();
			},
			{ wrapper }
		);
		await waitFor(() => expect(result.current.location).toEqual(coords));

		expect(lookup).not.toHaveBeenCalled();
	});

	it("neither reports nor stores the stand-in a failed lookup resolves to", async () => {
		const fallback = { accuracy: 0, latitude: 0, longitude: 0 };
		vi.spyOn(location, "getCurrent").mockResolvedValue(fallback);

		const { result } = renderHook(() => ({ here: useCurrentLocation(), storage: useStorage() }), { wrapper });
		await waitFor(() => expect(result.current.here.isLoading).toBe(false));

		expect(result.current.here.location).toBeNull();
		expect(result.current.storage.getFrom("user.location")).toBeFalsy();
	});

	it("asks again when the stored position is the stand-in", async () => {
		const coords = { accuracy: 5, latitude: 3, longitude: 4 };
		vi.spyOn(location, "getCurrent").mockResolvedValue(coords);

		const { result } = renderHook(
			() => {
				const storage = useStorage();
				React.useState(() =>
					storage.sendTo("user.location", {
						coords: { accuracy: 0, latitude: 0, longitude: 0 },
						timestamp: Date.now(),
					})
				);
				return useCurrentLocation();
			},
			{ wrapper }
		);

		await waitFor(() => expect(result.current.location).toEqual(coords));
	});

	it("stays without a position when the lookup fails", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		vi.spyOn(location, "getCurrent").mockRejectedValue(new Error("denied"));

		const { result } = renderHook(() => useCurrentLocation(), { wrapper });
		await waitFor(() => expect(result.current.isLoading).toBe(false));

		expect(result.current.location).toBeNull();
	});
});
