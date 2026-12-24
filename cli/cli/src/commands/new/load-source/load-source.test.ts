import { describe, expect, it, vi } from "vitest";

import type { PluginImporter } from "../../../plugin/index.js";
import { loadSource } from "./load-source.js";

const BASE = { org: "acme", name: "my-tool", cwd: "/work", token: "ghp_x" };

describe("loadSource", () => {
	it("loads the github source plugin with the admin token and the new repository", async () => {
		const sourceImpl = { key: "source", providerName: "github" };
		const createPlugin = vi.fn((_options: Record<string, unknown>) => ({
			name: "github",
			capabilities: { source: () => sourceImpl },
		}));
		const importer = vi.fn(async () => ({ createPlugin })) as unknown as PluginImporter;
		const loaded = await loadSource({ ...BASE, importer });
		expect(loaded).toEqual({ source: sourceImpl });
		expect(createPlugin.mock.calls[0]![0]).toMatchObject({ repo: "acme/my-tool", cliToken: "ghp_x", org: "acme" });
	});

	it("returns a problem that says why the provider could not be loaded", async () => {
		const importer = vi.fn(async () => {
			throw new Error("MODULE_NOT_FOUND");
		}) as unknown as PluginImporter;
		const loaded = await loadSource({ ...BASE, importer });
		expect((loaded as { problem: string }).problem).toMatch(/source.*github.*not available: .*MODULE_NOT_FOUND/);
	});

	it("says the plugin does not implement the capability when it loads but offers no source", async () => {
		const importer = vi.fn(async () => ({
			createPlugin: () => ({ name: "github", capabilities: {} }),
		})) as unknown as PluginImporter;
		const loaded = await loadSource({ ...BASE, importer });
		expect((loaded as { problem: string }).problem).toMatch(/does not implement the `source` capability/);
	});
});
