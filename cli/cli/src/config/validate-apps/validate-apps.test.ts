import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it } from "vitest";

import { COMMAND_REGISTRY } from "../../interactive-menu/index.js";
import { RESERVED_APP_NAMES, validateApps } from "./validate-apps.js";

const thrown = (fn: () => void): unknown => {
	try {
		fn();
	} catch (error) {
		return error;
	}
};

describe("validateApps", () => {
	it("accepts no list, an empty list and a native app with its block", () => {
		expect(() => validateApps(undefined)).not.toThrow();
		expect(() => validateApps([])).not.toThrow();
		expect(() =>
			validateApps([{ name: "ios", path: "apps/ios", kind: "apple", apple: { scheme: "Example" } }])
		).not.toThrow();
	});

	it("refuses a list that is not a list", () => {
		const error = thrown(() => validateApps({} as never));
		expect(error).toBeInstanceOf(ConfigError);
		expect((error as Error).message).toMatch(/must be a list/);
	});

	it("refuses an entry that is not an object, or has no name or folder", () => {
		expect((thrown(() => validateApps(["ios"] as never)) as Error).message).toMatch(/apps\[0\]` must be an object/);
		expect((thrown(() => validateApps([{ name: " ", path: "a" }])) as Error).message).toMatch(/apps\[0\]\.name/);
		expect((thrown(() => validateApps([{ name: "ios", path: "" }])) as Error).message).toMatch(/apps\[0\]\.path/);
	});

	it("refuses a kind that is not a string and an apple block that is not an object", () => {
		expect((thrown(() => validateApps([{ name: "ios", path: "a", kind: 3 }] as never)) as Error).message).toMatch(
			/\.kind/
		);
		expect((thrown(() => validateApps([{ name: "ios", path: "a", apple: [] }] as never)) as Error).message).toMatch(
			/\.apple/
		);
	});

	it("refuses a name used twice", () => {
		const error = thrown(() =>
			validateApps([
				{ name: "ios", path: "a" },
				{ name: "ios", path: "b" },
			])
		);
		expect((error as Error).message).toMatch(/apps\[1\]\.name` "ios" is used by another app/);
	});

	it("refuses a name that is a subcommand of install, open or deploy, and says which verb", () => {
		for (const [verb, words] of Object.entries(RESERVED_APP_NAMES)) {
			for (const word of words) {
				const error = thrown(() => validateApps([{ name: word, path: "a" }]));
				expect(error).toBeInstanceOf(ConfigError);
				expect((error as Error).message).toContain(`subcommand of \`${verb}\``);
			}
		}
	});
});

describe("RESERVED_APP_NAMES", () => {
	it("names every subcommand the command registry has under install, open and deploy", () => {
		for (const verb of Object.keys(RESERVED_APP_NAMES)) {
			const subcommands = COMMAND_REGISTRY.map((entry) => entry.name.split(" "))
				.filter(([first, second]) => first === verb && second !== undefined)
				.map(([, second]) => second as string);
			const listed: readonly string[] = RESERVED_APP_NAMES[verb as keyof typeof RESERVED_APP_NAMES];
			for (const subcommand of subcommands) expect(listed).toContain(subcommand);
		}
	});
});
