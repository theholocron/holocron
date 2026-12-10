import { describe, expect, it } from "vitest";

import { secretRoutes } from "./secret-routes.js";

describe("secretRoutes", () => {
	it("gives one route per entry for the environment, with its keys and scope", () => {
		expect(
			secretRoutes(
				[
					{ environment: "CI", keys: ["A", "B"], scope: "org=theholocron" },
					{ environment: "CI", keys: ["C"] },
					{ environment: "Other", keys: ["D"] },
				],
				"CI"
			)
		).toEqual([
			{ scope: { kind: "organization", name: "theholocron" }, keys: ["A", "B"] },
			{ scope: { kind: "repo" }, keys: ["C"] },
		]);
	});

	it("carries keepReaders to its route", () => {
		expect(
			secretRoutes([{ environment: "CI", keys: ["A"], scope: "org=o", repos: ["o/x"], keepReaders: true }], "CI")
		).toEqual([
			{
				scope: { kind: "organization", name: "o", visibility: "selected", repos: ["x"] },
				keys: ["A"],
				keepReaders: true,
			},
		]);
	});

	it("leaves keys out when the entry lists none, so every key the vault holds is used", () => {
		expect(secretRoutes([{ environment: "CI", scope: "env=prod" }], "CI")).toEqual([
			{ scope: { kind: "environment", name: "prod" } },
		]);
	});

	it("has no routes for an environment no entry names, or when the config has no entries", () => {
		expect(secretRoutes([{ environment: "CI" }], "Other")).toEqual([]);
		expect(secretRoutes(undefined, "CI")).toEqual([]);
	});

	it("throws on a scope it cannot read", () => {
		expect(() => secretRoutes([{ environment: "CI", scope: "nowhere" }], "CI")).toThrow();
	});

	it("gives an organization scope its readers, as names in the organization", () => {
		expect(
			secretRoutes(
				[
					{
						environment: "CI",
						keys: ["A"],
						scope: "org=theholocron",
						repos: ["theholocron/holocron", ".github"],
					},
				],
				"CI"
			)
		).toEqual([
			{
				scope: {
					kind: "organization",
					name: "theholocron",
					visibility: "selected",
					repos: ["holocron", ".github"],
				},
				keys: ["A"],
			},
		]);
	});
});

describe("secretRoutes and a circleci entry", () => {
	it("leaves it out: it is not a route into `secrets`", () => {
		expect(
			secretRoutes(
				[
					{ environment: "ci", scope: "circleci", keys: ["A"] },
					{ environment: "ci", keys: ["B"] },
				],
				"ci"
			)
		).toEqual([{ scope: { kind: "repo" }, keys: ["B"] }]);
	});
});
