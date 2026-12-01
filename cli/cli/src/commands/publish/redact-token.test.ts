import { describe, expect, it } from "vitest";

import { redactToken } from "./redact-token.js";

describe("redactToken", () => {
	it("masks every occurrence", () => {
		expect(redactToken("a npm_x b npm_x", "npm_x")).toBe("a *** b ***");
	});
	it("leaves the text alone with no token", () => {
		expect(redactToken("a b", undefined)).toBe("a b");
	});
});
