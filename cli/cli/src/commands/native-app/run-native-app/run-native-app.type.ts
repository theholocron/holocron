import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../../plugin/index.js";

/** What {@link runNativeApp} needs. */
export interface RunNativeAppInput {
	/** The task word of `holocron run <task>`: `build` or `test:unit` (or `test`, with `unit` as the job). */
	task: string;
	/** The word after the task, where an app's name may stand. */
	job: string | undefined;
	/** The words after the job (`holocron run test unit <app>` puts the app here). */
	args: readonly string[];
	/** The folder the command runs in; the config is found from here. */
	cwd: string;
	/** The runtime context handed to the provider; `dryRun` prints the commands and runs none. */
	context: RuntimeContext;
	/** Reads the config. Defaults to `loadConfig`; a repository with no config is not an error, the run is not native. */
	load?: (cwd: string) => Promise<LoadedConfig>;
	/** Loads the `native` provider alone. Defaults to a loader over the config's `native` entry. */
	loader?: PluginLoader;
	/** Where the lines go. Defaults to the console. */
	print?: (line: string) => void;
}

/** How a `run <task> <app>` went, or that it was not about a native app at all. */
export type NativeRunReport =
	/** No app of the `native` provider has that name: the command goes on as `run` always has. */
	| { handled: false }
	/** The run was a native app's. `skip` means it cannot run on this machine; it is not a failure. */
	| { handled: true; status: "ok" | "fail" | "skip" };
