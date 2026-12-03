import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../../plugin/index.js";
import type { resolveApp, WorkspaceApp } from "../../resolve-app/index.js";

/** The app's config, the runtime context and the plugin loader over them: what `sync` and `deploy` load first. */
export interface LoadedApp {
	app: WorkspaceApp;
	loaded: LoadedConfig;
	context: RuntimeContext;
	loader: PluginLoader;
}

/** The collaborators of {@link loadAppSeam}; each defaults to the real one. */
export interface LoadAppDeps {
	resolveApp: typeof resolveApp;
	loadConfig: (cwd: string) => Promise<LoadedConfig>;
	applyResolvedConfig: (argv: { org?: string }, resolved: LoadedConfig["resolved"]) => void;
	makeLoader: (resolved: LoadedConfig["resolved"], context: RuntimeContext) => PluginLoader;
}
