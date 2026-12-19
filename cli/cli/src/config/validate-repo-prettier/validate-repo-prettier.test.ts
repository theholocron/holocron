import { describe, expect, it } from "vitest";

import { validateRepoPrettier } from "./validate-repo-prettier.js";

describe("validateRepoPrettier", () => {
	it("accepts nothing and a reason", () => {
		expect(() => validateRepoPrettier(undefined)).not.toThrow();
		expect(() => validateRepoPrettier({ reason: "why" })).not.toThrow();
	});
	it("refuses a value that is not an object", () => {
		expect(() => validateRepoPrettier("x" as never)).toThrow(/must be an object/);
		expect(() => validateRepoPrettier([] as never)).toThrow(/must be an object/);
	});
	it("refuses an unknown key and an empty reason", () => {
		expect(() => validateRepoPrettier({ semi: false } as never)).toThrow(/no `semi`/);
		expect(() => validateRepoPrettier({ reason: " " })).toThrow(/non-empty/);
	});
});
