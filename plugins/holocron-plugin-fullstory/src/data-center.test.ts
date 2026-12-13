import { describe, expect, it } from "vitest";

import { dataCenterOf, orgLabel } from "./data-center.js";

describe("dataCenterOf", () => {
	it("reads the prefix of a key", () => {
		expect(dataCenterOf("na1.abc")).toBe("na1");
		expect(dataCenterOf("eu1.abc")).toBe("eu1");
	});

	it("returns undefined for a key made before the prefix existed", () => {
		expect(dataCenterOf("abcdef")).toBeUndefined();
	});
});

describe("orgLabel", () => {
	it("names the vendor and the data center when there is one", () => {
		expect(orgLabel("na1.abc")).toBe("fullstory (na1)");
		expect(orgLabel("abc")).toBe("fullstory");
	});
});
