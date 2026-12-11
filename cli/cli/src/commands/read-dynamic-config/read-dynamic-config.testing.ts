import { vi } from "vitest";

import { type LoadedConfig, resolveConfig } from "../../config/index.js";
import { type PluginImporter, PluginLoader, type RuntimeContext } from "../../plugin/index.js";

/** A config whose CircleCI mode is `mode`; `undefined` leaves `ci.circleci` out. */
export function circleciLoaded(mode: "side-by-side" | "fallback" | "primary" | undefined): LoadedConfig {
	return {
		resolved: resolveConfig({
			name: "demo",
			providers: {},
			...(mode === undefined ? {} : { ci: { circleci: { mode } } }),
		}),
		filepath: "/repo/holocron.config.json",
	};
}

/** A loader whose CircleCI plugin is `ci`; `undefined` is a plugin that cannot be imported. */
export function circleciLoader(
	loaded: LoadedConfig,
	ci: Record<string, unknown> | undefined,
	context: Partial<RuntimeContext> = {}
) {
	const createPlugin = vi.fn((_options: { cliToken?: string }) => ({
		name: "circleci",
		capabilities: { ci: () => ci },
	}));
	const importer = vi.fn(async (pkg: string) => {
		if (!ci) throw new Error(`MODULE_NOT_FOUND: ${pkg}`);
		return { createPlugin };
	});
	const loader = new PluginLoader(
		loaded.resolved,
		{ repoRoot: "/repo", repo: "acme/demo", ...context },
		importer as unknown as PluginImporter
	);
	return { loader, importer, createPlugin };
}
