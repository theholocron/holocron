import { describe, expect, it } from "vitest";

import { resolveConfig } from "../../config/index.js";
import type { AuthImporter, PluginToken } from "../auth/index.js";
import { expectedTokens } from "./expected-tokens.js";

type Raw = Parameters<typeof resolveConfig>[0];

const loaded = {
	resolved: resolveConfig({ name: "demo", providers: { source: "github", dns: "cloudflare" } } as Raw),
};

const token = (envName: string, extra: Partial<PluginToken> = {}): PluginToken => ({
	envName,
	keyringKey: envName.toLowerCase(),
	...extra,
});

const importerOf =
	(byPackage: Record<string, PluginToken[]>): AuthImporter =>
	async (pkg) => {
		const tokens = byPackage[pkg];
		if (!tokens) throw new Error(`MODULE_NOT_FOUND: ${pkg}`);
		return { tokens };
	};

describe("expectedTokens", () => {
	it("treats a token with no declaration as required and one marked optional as optional", async () => {
		const importer = importerOf({
			"@theholocron/holocron-plugin-github": [token("A_REQUIRED"), token("B_OPTIONAL", { optional: true })],
		});
		expect(await expectedTokens({ loaded, importer })).toEqual([
			{ name: "A_REQUIRED", optional: false },
			{ name: "B_OPTIONAL", optional: true },
		]);
	});

	it("treats a token declared for ci only as optional, but one that also names local or dev as required", async () => {
		const importer = importerOf({
			"@theholocron/holocron-plugin-github": [
				token("CI_ONLY", { expect: { layers: ["ci"] } }),
				token("CI_ONLY_PERMISSIONS", { expect: { permissions: { ci: { read: "required" } } } }),
				token("ON_DEV", { expect: { layers: ["ci", "dev"] } }),
				token("ON_LOCAL", { expect: { permissions: { local: { read: "required" } } } }),
			],
		});
		expect(await expectedTokens({ loaded, importer })).toEqual([
			{ name: "CI_ONLY", optional: true },
			{ name: "CI_ONLY_PERMISSIONS", optional: true },
			{ name: "ON_DEV", optional: false },
			{ name: "ON_LOCAL", optional: false },
		]);
	});

	it("carries the reason of a token doctor.unusedTokens names, and nothing for a permission-only entry", async () => {
		const importer = importerOf({
			"@theholocron/holocron-plugin-github": [token("A"), token("B"), token("C")],
		});
		const withDoctor = {
			resolved: resolveConfig({
				name: "demo",
				providers: { source: "github" },
				doctor: { unusedTokens: { A: true, B: { permissions: ["pages"] }, C: { reason: "no C" } } },
			} as Raw),
		};
		expect(await expectedTokens({ loaded: withDoctor, importer })).toEqual([
			{ name: "A", optional: false, unused: "not used by this repo" },
			{ name: "B", optional: false },
			{ name: "C", optional: false, unused: "no C" },
		]);
	});

	it("keeps a name required when any plugin needs it, and skips a plugin that cannot be loaded", async () => {
		const importer = importerOf({
			"@theholocron/holocron-plugin-github": [token("SHARED", { expect: { layers: ["ci"] } })],
			"@theholocron/holocron-plugin-cloudflare": [token("SHARED")],
		});
		expect(await expectedTokens({ loaded, importer })).toEqual([{ name: "SHARED", optional: false }]);
	});
});
