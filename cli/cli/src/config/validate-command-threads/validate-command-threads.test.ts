import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it } from "vitest";

import { validateCommandThreads } from "./validate-command-threads.js";

describe("validateCommandThreads", () => {
	it("accepts no block, an empty block and each mode", () => {
		expect(() => validateCommandThreads(undefined)).not.toThrow();
		expect(() => validateCommandThreads({})).not.toThrow();
		for (const commandThreads of ["agents", "all", "off"] as const) {
			expect(() => validateCommandThreads({ commandThreads })).not.toThrow();
		}
	});

	it("refuses another value, naming the allowed ones", () => {
		const err = (() => {
			try {
				validateCommandThreads({ commandThreads: "humans" as never });
			} catch (e) {
				return e;
			}
		})();
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as ConfigError).message).toMatch(/"agents", "all", "off"/);
		expect(() => validateCommandThreads({ commandThreads: 3 as never })).toThrow(ConfigError);
	});
});
