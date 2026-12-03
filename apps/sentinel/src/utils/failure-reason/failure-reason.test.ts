import { describe, expect, it } from "vitest";

import { failureReason } from "./failure-reason.js";

describe("failureReason", () => {
	it("is the message of an Error, and never its stack", () => {
		const err = new Error("GitHub GET /repos/o/r → 403");
		expect(failureReason(err)).toBe("GitHub GET /repos/o/r → 403");
		expect(failureReason(err)).not.toContain("at ");
	});

	it("is a fixed phrase for anything that is not an Error, whatever the value holds", () => {
		const phrase = "a value that is not an Error was thrown";
		expect(failureReason("nope")).toBe(phrase);
		expect(failureReason({ stack: "Error: x\n    at secret (/srv/app.js:1:1)", message: "m" })).toBe(phrase);
		expect(failureReason(42)).toBe(phrase);
		expect(failureReason(null)).toBe(phrase);
		expect(failureReason(undefined)).toBe(phrase);
	});
});
