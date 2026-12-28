import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it } from "vitest";

import type { AppConfig } from "../config/index.js";
import { validateFlags } from "./validate-flags.js";

const initial = { production: false, preview: true, development: true };
const app = (flags: unknown): AppConfig[] => [{ name: "web", path: "apps/web", flags: flags as never }];
const message = (apps: AppConfig[]): string => {
	try {
		validateFlags(apps);
	} catch (error) {
		expect(error).toBeInstanceOf(ConfigError);
		return (error as Error).message;
	}
	return "";
};

describe("validateFlags", () => {
	it("accepts no apps, an app with no flags, and well-formed flags", () => {
		expect(() => validateFlags(undefined)).not.toThrow();
		expect(() => validateFlags([{ name: "web", path: "w" }])).not.toThrow();
		expect(() => validateFlags(["x" as never])).not.toThrow();
		expect(() =>
			validateFlags(
				app([
					{ key: "new-checkout", type: "boolean", initial },
					{
						key: "hero",
						type: "string",
						values: ["a", "b"],
						initial: { production: "a" },
						fallback: "a",
						description: "d",
					},
					{ key: "cfg", type: "json", values: [{ a: 1 }], initial: { production: { a: 1 } } },
				])
			)
		).not.toThrow();
	});

	it.each([
		["a flags value that is not a list", {}, /apps\[0\]\.flags` must be a list/],
		["an entry that is not an object", ["x"], /flags\[0\]` must be an object/],
		["a bad key", [{ key: "no spaces", type: "boolean", initial }], /\.key` must be letters/],
		["no key", [{ type: "boolean", initial }], /\.key` must be letters/],
		["an unknown type", [{ key: "k", type: "date", initial }], /\.type` must be one of/],
		[
			"a non-string description",
			[{ key: "k", type: "boolean", description: 1, initial }],
			/description` must be a string/,
		],
		["values on a boolean", [{ key: "k", type: "boolean", values: [true], initial }], /not allowed on a boolean/],
		[
			"no values on a string",
			[{ key: "k", type: "string", initial: { production: "a" } }],
			/must list the allowed values/,
		],
		[
			"an empty values list",
			[{ key: "k", type: "string", values: [], initial: { production: "a" } }],
			/must list the allowed/,
		],
		[
			"a value of the wrong type",
			[{ key: "k", type: "number", values: [1, "2"], initial: { production: 1 } }],
			/values\[1\]` is not a number/,
		],
		["no initial", [{ key: "k", type: "boolean" }], /initial` must give the starting value/],
		["an empty initial", [{ key: "k", type: "boolean", initial: {} }], /initial` must give the starting value/],
		[
			"an initial outside the values",
			[{ key: "k", type: "string", values: ["a"], initial: { production: "z" } }],
			/initial\.production` is "z"/,
		],
		["a fallback outside the values", [{ key: "k", type: "boolean", initial, fallback: "x" }], /fallback` is "x"/],
	])("refuses %s", (_name, flags, pattern) => {
		expect(message(app(flags))).toMatch(pattern);
	});

	it("refuses a key used twice in one app but not across apps", () => {
		const flag = { key: "k", type: "boolean", initial };
		expect(message(app([flag, flag]))).toMatch(/"k" is used by another flag/);
		expect(() =>
			validateFlags([
				{ name: "a", path: "a", flags: [flag as never] },
				{ name: "b", path: "b", flags: [flag as never] },
			])
		).not.toThrow();
	});
});
