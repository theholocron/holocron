import { describe, expect, it } from "vitest";

import { prKey } from "../pr-key/index.js";
import { parsePrKey } from "./parse-pr-key.js";

describe("parsePrKey", () => {
	it("reads back what prKey wrote", () => {
		expect(parsePrKey(prKey("theholocron/holocron", 123))).toEqual({ repo: "theholocron/holocron", number: 123 });
	});

	it("gives undefined for a key that is no pull request's", () => {
		expect(parsePrKey(undefined)).toBeUndefined();
		expect(parsePrKey("theholocron/holocron#abc")).toBeUndefined();
		expect(parsePrKey("holocron#1")).toBeUndefined();
		expect(parsePrKey("a/b/c#1")).toBeUndefined();
	});
});
