import { describe, expect, it } from "vitest";

import type { RepoSecretGrant } from "../config/index.js";
import { validateSecretsGrant } from "./validate-secrets-grant.js";

const bad = (value: unknown) => () => validateSecretsGrant(value as RepoSecretGrant[]);

describe("validateSecretsGrant", () => {
	it("accepts nothing, an empty list and well-formed entries", () => {
		expect(() => validateSecretsGrant(undefined)).not.toThrow();
		expect(() => validateSecretsGrant([])).not.toThrow();
		expect(() =>
			validateSecretsGrant([
				{ org: "theholocron", keys: ["HOLOCRON_FERN_TOKEN", "_X1"] },
				{ org: "other", keys: ["A"] },
			])
		).not.toThrow();
	});

	it("refuses what is not a list of objects", () => {
		expect(bad({})).toThrow(/must be a list/);
		expect(bad([null])).toThrow(/repo\.secrets\.grant\[0\]` must be an object/);
		expect(bad(["x"])).toThrow(/must be an object/);
		expect(bad([[]])).toThrow(/must be an object/);
	});

	it("refuses a key it does not know", () => {
		expect(bad([{ org: "o", keys: ["A"], repos: [] }])).toThrow(/has no `repos`/);
	});

	it("refuses a missing or malformed org", () => {
		expect(bad([{ keys: ["A"] }])).toThrow(/needs `org`/);
		expect(bad([{ org: "", keys: ["A"] }])).toThrow(/needs `org`/);
		expect(bad([{ org: "a/b", keys: ["A"] }])).toThrow(/needs `org`/);
		expect(bad([{ org: "a b", keys: ["A"] }])).toThrow(/needs `org`/);
		expect(bad([{ org: 3, keys: ["A"] }])).toThrow(/needs `org`/);
	});

	it("refuses an organization named twice, whatever the case", () => {
		expect(
			bad([
				{ org: "acme", keys: ["A"] },
				{ org: "ACME", keys: ["B"] },
			])
		).toThrow(/repo\.secrets\.grant\[1\]` names the organization "ACME" again/);
	});

	it("refuses missing, empty or non-list keys", () => {
		expect(bad([{ org: "o" }])).toThrow(/needs `keys`/);
		expect(bad([{ org: "o", keys: [] }])).toThrow(/needs `keys`/);
		expect(bad([{ org: "o", keys: "A" }])).toThrow(/needs `keys`/);
	});

	it("refuses a key that is not a secret name", () => {
		expect(bad([{ org: "o", keys: ["1A"] }])).toThrow(/lists "1A"/);
		expect(bad([{ org: "o", keys: ["A-B"] }])).toThrow(/lists "A-B"/);
		expect(bad([{ org: "o", keys: [""] }])).toThrow(/lists ""/);
		expect(bad([{ org: "o", keys: [7] }])).toThrow(/lists 7/);
	});

	it("refuses a key given twice whatever the case", () => {
		expect(bad([{ org: "o", keys: ["A", "a"] }])).toThrow(/lists "a" twice/);
	});
});
