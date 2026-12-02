import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it } from "vitest";

import { resolveConfig } from "../config/index.js";
import { validateCommandLog } from "./validate-command-log.js";

describe("validateCommandLog", () => {
	it("accepts no block, an empty block and each mode", () => {
		expect(() => validateCommandLog(undefined)).not.toThrow();
		expect(() => validateCommandLog({})).not.toThrow();
		for (const commandLog of ["agents", "all", "off"] as const) {
			expect(() => validateCommandLog({ commandLog })).not.toThrow();
		}
	});

	it("refuses another value, naming the allowed ones", () => {
		const err = (() => {
			try {
				validateCommandLog({ commandLog: "humans" as never });
			} catch (e) {
				return e;
			}
		})();
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as ConfigError).message).toMatch(/"agents", "all", "off"/);
		expect(() => validateCommandLog({ commandLog: 3 as never })).toThrow(ConfigError);
	});

	it("refuses a block that is not an object", () => {
		expect(() => validateCommandLog("all" as never)).toThrow(ConfigError);
		expect(() => validateCommandLog(null as never)).toThrow(ConfigError);
		expect(() => validateCommandLog([] as never)).toThrow(ConfigError);
	});

	it("is read by resolveConfig and passed through", () => {
		const base = { name: "x", providers: {} };
		expect(resolveConfig({ ...base, notifications: { commandLog: "all" } } as never).notifications).toEqual({
			commandLog: "all",
		});
		expect(() => resolveConfig({ ...base, notifications: { commandLog: "x" } } as never)).toThrow(ConfigError);
	});
});
