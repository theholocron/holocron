import { describe, expect, it } from "vitest";

import { resolveConfig } from "../../config/config/index.js";
import { PluginLoader } from "./loader.js";
import type { PluginImporter } from "./loader.type.js";

/** The `cliToken` a plugin loaded by name is created with, for a run given these `--token` values. */
async function tokenGiven(
	tokens: { cliToken?: string; cliTokens?: Record<string, string> },
	options: Record<string, unknown> = {}
): Promise<unknown> {
	let given: unknown = "never created";
	const importer = (async () => ({
		createPlugin: (created: { cliToken?: unknown }) => {
			given = created.cliToken;
			return { name: "circleci", capabilities: { ci: () => ({}) } };
		},
	})) as unknown as PluginImporter;
	const loader = new PluginLoader(
		resolveConfig({ name: "demo", providers: {} }),
		{ repoRoot: "/tmp/test-repo", repo: "theholocron/holocron", ...tokens },
		importer
	);
	await loader.loadNamedCapability("circleci", options, "ci");
	return given;
}

describe("the --token a plugin loaded by name gets (#3204)", () => {
	it("never gets the bare one", async () => {
		await expect(tokenGiven({ cliToken: "ghp_bare" })).resolves.toBeUndefined();
	});

	it("gets the one addressed to it, with or without a bare one beside it", async () => {
		await expect(tokenGiven({ cliTokens: { circleci: "cci" } })).resolves.toBe("cci");
		await expect(tokenGiven({ cliToken: "ghp_bare", cliTokens: { circleci: "cci" } })).resolves.toBe("cci");
	});

	it("gets nothing meant for another provider", async () => {
		await expect(tokenGiven({ cliTokens: { github: "ghp" } })).resolves.toBeUndefined();
	});

	it("keeps a token its caller passes as an option", async () => {
		await expect(tokenGiven({ cliToken: "ghp_bare" }, { cliToken: "from-caller" })).resolves.toBe("from-caller");
	});
});
