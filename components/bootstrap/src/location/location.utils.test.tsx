import { describe, expect, it } from "vitest";

import { isFreshLocation, LOCATION_MAXIMUM_AGE } from "./location.utils";

const coords = { latitude: 1, longitude: 2 };

describe("isFreshLocation", () => {
	it("accepts a recent position", () => {
		expect(isFreshLocation({ coords, timestamp: 1000 }, 1000)).toBe(true);
	});

	it.each([null, "x", { coords }, { timestamp: 0 }])("rejects %o", (data) => {
		expect(isFreshLocation(data, 0)).toBe(false);
	});

	it("rejects an old position", () => {
		expect(isFreshLocation({ coords, timestamp: 0 }, LOCATION_MAXIMUM_AGE)).toBe(false);
	});
});
