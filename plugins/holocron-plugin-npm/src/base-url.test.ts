import { describe, expect, it } from "vitest";

import { registryBaseUrl } from "./base-url.js";

describe("registryBaseUrl", () => {
	it("is undefined with no baseUrl, so the client uses npm's own host", () => {
		expect(registryBaseUrl({})).toBeUndefined();
		expect(registryBaseUrl({ unsafeBaseUrl: true })).toBeUndefined();
	});

	it("refuses a baseUrl unless unsafeBaseUrl is set", () => {
		expect(() => registryBaseUrl({ baseUrl: "https://elsewhere.test.invalid" })).toThrow(
			/refusing to send the npm token to a custom `baseUrl`/
		);
		expect(() => registryBaseUrl({ baseUrl: "http://plain.test.invalid", unsafeBaseUrl: false })).toThrow();
	});

	it("returns the baseUrl when unsafeBaseUrl is set", () => {
		expect(registryBaseUrl({ baseUrl: "https://r.test.invalid", unsafeBaseUrl: true })).toBe(
			"https://r.test.invalid"
		);
	});
});
