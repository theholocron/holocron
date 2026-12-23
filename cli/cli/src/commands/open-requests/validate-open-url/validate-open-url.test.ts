import { describe, expect, it } from "vitest";

import { validateOpenUrl } from "./validate-open-url.js";

const DOMAINS = ["rando-id.dev", "rando.id"];

describe("validateOpenUrl", () => {
	it("accepts https hosts that are, or are under, a named domain, and tidies them", () => {
		expect(validateOpenUrl("https://feat-x-api.rando-id.dev", DOMAINS)).toBe("https://feat-x-api.rando-id.dev");
		expect(validateOpenUrl("HTTPS://Feat-X-API.Rando-ID.dev/", DOMAINS)).toBe("https://feat-x-api.rando-id.dev");
		expect(validateOpenUrl("https://rando.id/api/v1/", DOMAINS)).toBe("https://rando.id/api/v1");
	});

	it.each([
		["http://x-api.rando-id.dev", "only https"],
		["https://user:pw@x-api.rando-id.dev", "user name or password"],
		["https://user@x-api.rando-id.dev", "user name or password"],
		["https://x-api.rando-id.dev:8443", "port"],
		["https://x-api.rando-id.dev/?a=1", "query"],
		["https://x-api.rando-id.dev/#f", "query or a fragment"],
		["https://evilrando-id.dev", "is not under"],
		["https://rando-id.dev.evil.com", "is not under"],
		["https://x.rando-id.dev@evil.com", "user name or password"],
		["https://localhost", "is not under"],
		["not a url", "not a URL"],
	])("refuses %s", (value, why) => {
		expect(() => validateOpenUrl(value, DOMAINS)).toThrow(why);
	});

	it("refuses every URL when no domain is named", () => {
		expect(() => validateOpenUrl("https://x.rando-id.dev", [])).toThrow("baseUrlDomains");
	});

	it("never repeats a password in its message", () => {
		const err = (() => {
			try {
				validateOpenUrl("https://u:topsecret@x.rando-id.dev", DOMAINS);
			} catch (e) {
				return e as Error;
			}
		})();
		expect(err?.message).not.toContain("topsecret");
	});
});
