import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it } from "vitest";

import { instanceDeclaration } from "./instance-declaration.js";

const preview = (entry: unknown) => ({ instances: { preview: entry } });

describe("instanceDeclaration", () => {
	it("is undefined when the app declares no preview instance", () => {
		expect(instanceDeclaration("sentinel", {})).toBeUndefined();
		expect(instanceDeclaration("sentinel", { instances: "none" })).toBeUndefined();
		expect(instanceDeclaration("sentinel", { instances: {} })).toBeUndefined();
		expect(instanceDeclaration("sentinel", preview(null))).toBeUndefined();
		expect(instanceDeclaration("sentinel", preview("sentinel-preview"))).toBeUndefined();
	});

	it("leaves the project and domain to previewInstance and defaults every list to empty", () => {
		expect(
			instanceDeclaration(
				"sentinel",
				preview({ project: "sentinel-preview", domain: "sentinel-preview.example.dev" })
			)
		).toEqual({ generate: [], values: {}, copy: [] });
	});

	it("reads the three lists", () => {
		expect(
			instanceDeclaration(
				"sentinel",
				preview({
					project: "sentinel-preview",
					generate: ["CRON_SECRET"],
					values: { HOLOCRON_ENVIRONMENT: "preview", SENTINEL_DEFAULT_BRANCH: "alpha" },
					copy: ["HOLOCRON_AXIOM_ORG"],
				})
			)
		).toEqual({
			generate: ["CRON_SECRET"],
			values: { HOLOCRON_ENVIRONMENT: "preview", SENTINEL_DEFAULT_BRANCH: "alpha" },
			copy: ["HOLOCRON_AXIOM_ORG"],
		});
	});

	it.each([
		["generate", "a string", { generate: "CRON_SECRET" }],
		["generate", "a number in the list", { generate: [3] }],
		["generate", "an empty name", { generate: [""] }],
		["copy", "an object", { copy: {} }],
		["copy", "a number in the list", { copy: ["A", 1] }],
	])("refuses %s given as %s", (list, _kind, entry) => {
		const err = (() => {
			try {
				instanceDeclaration("sentinel", preview({ project: "p", ...entry }));
			} catch (error) {
				return error;
			}
		})();
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as ConfigError).message).toMatch(
			new RegExp(`sentinel: .instances.preview.${list}. must be a list`)
		);
	});

	it("refuses a name listed twice", () => {
		const err = (() => {
			try {
				instanceDeclaration("sentinel", preview({ project: "p", copy: ["A", "B", "A"] }));
			} catch (error) {
				return error;
			}
		})();
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as ConfigError).message).toMatch(/copy. lists A twice/);
	});

	it("refuses a generate name the CLI does not make up, saying a person makes a vendor's token", () => {
		const err = (() => {
			try {
				instanceDeclaration("sentinel", preview({ project: "p", generate: ["CRON_SECRET", "VERCEL_TOKEN"] }));
			} catch (error) {
				return error;
			}
		})();
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as ConfigError).message).toMatch(/names VERCEL_TOKEN, which the CLI does not make up/);
	});

	it.each([
		["a list", ["A"]],
		["a string", "A=1"],
		["null", null],
	])("refuses values given as %s", (_kind, values) => {
		const err = (() => {
			try {
				instanceDeclaration("sentinel", preview({ project: "p", values }));
			} catch (error) {
				return error;
			}
		})();
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as ConfigError).message).toMatch(/values. must be an object of names to values/);
	});

	it("refuses a value that is not a string, naming the name", () => {
		const err = (() => {
			try {
				instanceDeclaration("sentinel", preview({ project: "p", values: { FLAG: true } }));
			} catch (error) {
				return error;
			}
		})();
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as ConfigError).message).toMatch(/must give FLAG a string value/);
	});

	it("refuses an empty name in values", () => {
		const err = (() => {
			try {
				instanceDeclaration("sentinel", preview({ project: "p", values: { "": "x" } }));
			} catch (error) {
				return error;
			}
		})();
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as ConfigError).message).toMatch(/must give every name a string value/);
	});
});
