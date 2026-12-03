import { loadConfig } from "../../../config/index.js";
import { PluginLoader } from "../../../plugin/index.js";
import { applyResolvedConfig } from "../../apply-resolved-config/index.js";
import { resolveApp } from "../../resolve-app/index.js";
import { resolveOrg } from "../../resolve-org/index.js";
import type { InstanceSeamContext } from "../write-seams/write-seams.type.js";
import type { LoadAppDeps, LoadedApp } from "./load-app-seam.type.js";

const REAL: LoadAppDeps = {
	resolveApp,
	loadConfig,
	applyResolvedConfig,
	makeLoader: (resolved, context) => new PluginLoader(resolved, context),
};

/**
 * Loads an app the way `sync <app>` and `deploy <app>` do: found by its folder name, its own config, the runtime
 * context with the `--token` values and the plugin loader over them (spec `tech-new-instance-command`).
 *
 * @throws {Error} When no app has that name (the message lists the apps); a config that cannot be loaded throws its own.
 */
export async function loadAppSeam(
	context: InstanceSeamContext,
	appName: string,
	deps: Partial<LoadAppDeps> = {}
): Promise<LoadedApp> {
	const real = { ...REAL, ...deps };
	const lookup = await real.resolveApp(appName, context.cwd);
	const { app } = lookup;
	if (!app) {
		const names = lookup.names.length ? lookup.names.join(", ") : "none found";
		throw new Error(`no app named "${appName}" in this workspace (apps: ${names})`);
	}
	const loaded = await real.loadConfig(app.dir);
	const argv = context.org ? { org: context.org } : {};
	real.applyResolvedConfig(argv, loaded.resolved);
	const runtime = {
		repoRoot: app.dir,
		dryRun: context.dryRun,
		...context.tokens,
		org: resolveOrg(argv, loaded.resolved),
	};
	return { app, loaded, context: runtime, loader: real.makeLoader(loaded.resolved, runtime) };
}
