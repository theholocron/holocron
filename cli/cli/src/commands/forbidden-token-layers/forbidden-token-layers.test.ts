import { ConfigError } from "@theholocron/kyber/config";
import { describe, expect, it } from "vitest";

import type { PluginToken } from "../auth/index.js";
import { forbiddenTokenLayers } from "./forbidden-token-layers.js";

const base = { keyringKey: "k" };
const tokens: PluginToken[] = [
	{ ...base, envName: "A_TOKEN", expect: { layers: ["agent"], forbiddenLayers: ["prod", "local", "ci"] } },
	{
		...base,
		envName: "B_TOKEN",
		expect: { permissions: { dev: { pages: "required" } }, forbiddenLayers: ["preview"] },
	},
	{ ...base, envName: "C_TOKEN", expect: { layers: ["ci"] } },
	{ ...base, envName: "D_TOKEN" },
];

const caught = (fn: () => unknown): unknown => {
	try {
		fn();
	} catch (e) {
		return e;
	}
};

describe("forbiddenTokenLayers", () => {
	it("lists each forbidden layer per token, in layer order, with where the token is declared", () => {
		expect(forbiddenTokenLayers(tokens)).toEqual([
			{ envName: "A_TOKEN", layer: "local", declaredFor: ["agent"] },
			{ envName: "A_TOKEN", layer: "ci", declaredFor: ["agent"] },
			{ envName: "A_TOKEN", layer: "prod", declaredFor: ["agent"] },
			{ envName: "B_TOKEN", layer: "preview", declaredFor: ["dev"] },
		]);
	});

	it("is empty for a token with no forbiddenLayers, with no expect, and for no tokens", () => {
		expect(forbiddenTokenLayers([tokens[2]!, tokens[3]!])).toEqual([]);
		expect(forbiddenTokenLayers([])).toEqual([]);
	});

	it("narrows to a layer and to a token", () => {
		expect(forbiddenTokenLayers(tokens, { layer: "ci" }).map((f) => f.envName)).toEqual(["A_TOKEN"]);
		expect(forbiddenTokenLayers(tokens, { layer: "dev" })).toEqual([]);
		expect(forbiddenTokenLayers(tokens, { envName: "B_TOKEN" }).map((f) => f.layer)).toEqual(["preview"]);
		expect(forbiddenTokenLayers(tokens, { envName: "C_TOKEN" })).toEqual([]);
	});

	it("says nothing for a token whose only declaration is the forbidden layers", () => {
		expect(forbiddenTokenLayers([{ ...base, envName: "E", expect: { forbiddenLayers: ["dev"] } }])).toEqual([
			{ envName: "E", layer: "dev", declaredFor: [] },
		]);
	});

	it("rejects a layer that is both declared and forbidden, by layers or by permissions", () => {
		const byLayers = caught(() =>
			forbiddenTokenLayers([{ ...base, envName: "X", expect: { layers: ["ci"], forbiddenLayers: ["ci"] } }])
		);
		expect(byLayers).toBeInstanceOf(ConfigError);
		expect((byLayers as Error).message).toBe("X is both declared for and forbidden in the ci layer");
		const byPermissions = caught(() =>
			forbiddenTokenLayers([
				{
					...base,
					envName: "Y",
					expect: { permissions: { prod: { dns: "absent" } }, forbiddenLayers: ["prod"] },
				},
			])
		);
		expect(byPermissions).toBeInstanceOf(ConfigError);
	});

	it("rejects a layer word that is not one", () => {
		const err = caught(() =>
			forbiddenTokenLayers([{ ...base, envName: "Z", expect: { forbiddenLayers: ["test" as never] } }])
		);
		expect(err).toBeInstanceOf(ConfigError);
		expect((err as Error).message).toContain('forbids the layer "test"');
	});
});
