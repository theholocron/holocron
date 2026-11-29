import { describe, expect, it, vi } from "vitest";

import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader } from "../../../plugin/index.js";
import type { AppLookup } from "../../resolve-app/index.js";
import type { InstanceSeamContext } from "../write-seams/write-seams.type.js";
import { loadAppSeam } from "./load-app-seam.js";

const APP = { name: "sentinel", path: "apps/sentinel", dir: "/repo/apps/sentinel" };
const LOADED = { resolved: { org: "from-config" } } as unknown as LoadedConfig;
const LOADER = { marker: "loader" } as unknown as PluginLoader;

function context(overrides: Partial<InstanceSeamContext> = {}): InstanceSeamContext {
	return { cwd: "/repo", dryRun: false, tokens: {}, print: () => {}, ...overrides };
}

function deps(lookup: AppLookup) {
	return {
		resolveApp: vi.fn(async () => lookup),
		loadConfig: vi.fn(async () => LOADED),
		applyResolvedConfig: vi.fn(),
		makeLoader: vi.fn(() => LOADER),
	};
}

describe("loadAppSeam", () => {
	it("loads the app's own config and makes the loader over the runtime context", async () => {
		const d = deps({ repoRoot: "/repo", app: APP, names: ["sentinel"] });
		const loaded = await loadAppSeam(
			context({ dryRun: true, tokens: { cliToken: "t" }, org: "flag-org" }),
			"sentinel",
			d
		);
		expect(d.resolveApp).toHaveBeenCalledWith("sentinel", "/repo");
		expect(d.loadConfig).toHaveBeenCalledWith(APP.dir);
		expect(d.applyResolvedConfig).toHaveBeenCalledWith({ org: "flag-org" }, LOADED.resolved);
		expect(loaded.context).toEqual({ repoRoot: APP.dir, dryRun: true, cliToken: "t", org: "flag-org" });
		expect(d.makeLoader).toHaveBeenCalledWith(LOADED.resolved, loaded.context);
		expect(loaded.loader).toBe(LOADER);
		expect(loaded.app).toBe(APP);
	});

	it("reads the organization from the config when none was given", async () => {
		const d = deps({ repoRoot: "/repo", app: APP, names: ["sentinel"] });
		const loaded = await loadAppSeam(context(), "sentinel", d);
		expect(d.applyResolvedConfig).toHaveBeenCalledWith({}, LOADED.resolved);
		expect(loaded.context.org).toBe("from-config");
	});

	it("makes a real plugin loader over the config when none is injected", async () => {
		const d = {
			...deps({ repoRoot: "/repo", app: APP, names: ["sentinel"] }),
			loadConfig: vi.fn(async () => ({ resolved: { providers: {} } }) as unknown as LoadedConfig),
		};
		const { makeLoader: _unused, ...withoutLoader } = d;
		const loaded = await loadAppSeam(context(), "sentinel", withoutLoader);
		expect(loaded.loader.has("deployment")).toBe(false);
	});

	it("names the apps there are when none matches", async () => {
		const d = deps({ repoRoot: "/repo", names: ["comlink", "council"] });
		await expect(loadAppSeam(context(), "sentinel", d)).rejects.toThrow(
			'no app named "sentinel" in this workspace (apps: comlink, council)'
		);
		expect(d.loadConfig).not.toHaveBeenCalled();
	});

	it("says so when the workspace has no apps", async () => {
		const d = deps({ repoRoot: "/repo", names: [] });
		await expect(loadAppSeam(context(), "sentinel", d)).rejects.toThrow("apps: none found");
	});
});
