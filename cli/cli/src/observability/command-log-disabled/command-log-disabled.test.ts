import { describe, expect, it } from "vitest";

import { commandLogDisabled } from "./command-log-disabled.js";

describe("commandLogDisabled", () => {
	it("is off in CI and under test", () => {
		expect(commandLogDisabled({ CI: "true" })).toBe(true);
		expect(commandLogDisabled({ NODE_ENV: "test" })).toBe(true);
	});

	it("is on otherwise", () => {
		expect(commandLogDisabled({})).toBe(false);
		expect(commandLogDisabled({ CI: "false", NODE_ENV: "production" })).toBe(false);
	});

	it("reads the process environment when no source is given (vitest sets NODE_ENV=test)", () => {
		expect(commandLogDisabled()).toBe(true);
	});
});
