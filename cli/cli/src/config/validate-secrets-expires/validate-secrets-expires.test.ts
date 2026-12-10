import { describe, expect, it } from "vitest";

import { validateSecretsExpires } from "./validate-secrets-expires.js";

describe("validateSecretsExpires", () => {
	it("takes nothing, an empty object and real days", () => {
		expect(() => validateSecretsExpires(undefined)).not.toThrow();
		expect(() => validateSecretsExpires({})).not.toThrow();
		expect(() => validateSecretsExpires({ HOLOCRON_CIRCLECI_TOKEN: "2027-12-09" })).not.toThrow();
		expect(() => validateSecretsExpires({ leap_day: "2028-02-29" })).not.toThrow();
	});

	it.each([null, [], "2027-12-09"])("refuses %j in place of the object", (value) => {
		expect(() => validateSecretsExpires(value)).toThrow("must be an object");
	});

	it("refuses a key that is no secret name", () => {
		expect(() => validateSecretsExpires({ "1 token": "2027-12-09" })).toThrow("is not a secret name");
	});

	it.each(["2027-02-30", "2027-13-01", "2027-1-1", "next December", 20271209])("refuses %j as a date", (date) => {
		expect(() => validateSecretsExpires({ TOKEN: date })).toThrow("repo.secrets.expires.TOKEN");
	});
});
