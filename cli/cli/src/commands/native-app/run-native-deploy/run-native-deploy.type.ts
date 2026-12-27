import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../../plugin/index.js";

/** What {@link runNativeDeploy} needs. */
export interface RunNativeDeployInput {
	/** The word `deploy` was given where an app's name stands. */
	app: string | undefined;
	/** The `--env` values. */
	env: readonly string[] | string | undefined;
	/** `--allow-dirty`: release a checkout that has uncommitted changes. */
	allowDirty: boolean;
	/** The folder the command runs in; the config is found from here. */
	cwd: string;
	/** The runtime context handed to the provider; `dryRun` prints the commands and runs none. */
	context: RuntimeContext;
	/** Reads the config. Defaults to `loadConfig`. */
	load?: (cwd: string) => Promise<LoadedConfig>;
	/** Loads the `native` provider alone. Defaults to a loader over the config's `native` entry. */
	loader?: PluginLoader;
	/** Where the lines go. Defaults to the console. */
	print?: (line: string) => void;
}

/** How a `deploy <app>` went, or that it was not about a native app at all. */
export type NativeDeployReport =
	/** No app of the `native` provider has that name: `deploy` goes on as it always has. */
	| { handled: false }
	/** The run was a native app's. */
	| { handled: true; status: "ok" | "fail" | "skip" };
