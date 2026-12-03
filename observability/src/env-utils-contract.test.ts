import * as lookup from "@theholocron/env-utils/lookup";
import { describe, expect, it } from "vitest";

/**
 * The logger imports these names from `@theholocron/env-utils/lookup` (`logger/context.ts`). 1.0.0 shipped with the
 * range `^1.0.0` and a consumer got env-utils 1.16.0, which has no `detectEnvironment`, so the CLI failed to start.
 * The range is `workspace:^`, which publishes as the current major; this fails if the export ever goes missing.
 */
describe("the env-utils names the logger imports", () => {
	it.each(["createEnvLookup", "detectEnvironment", "isCI"])("exports %s", (name) => {
		expect(typeof (lookup as Record<string, unknown>)[name]).toBe("function");
	});
});
