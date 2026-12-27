import type { LoadedConfig } from "../../../config/index.js";
import type { NativeDevice, PluginLoader, RuntimeContext } from "../../../plugin/index.js";

/** What {@link runNativeCommand} needs. */
export interface RunNativeCommandInput {
	/** `install` puts the app on a device or this Mac; `open` opens its project in the platform's editor. */
	verb: "install" | "open";
	/** The app's name, the word after the verb. */
	app: string;
	/** `--device`: a kind, a name or an id. Only `install` uses it. */
	device?: string;
	/** `--register`: allow registering the device with the account. Only `install` uses it. */
	register: boolean;
	/** `--yes`: go ahead without asking. Required where there is no terminal. */
	yes: boolean;
	/** The folder the command runs in; the config is found from here. */
	cwd: string;
	/** The runtime context handed to the provider; `dryRun` prints the commands and runs none. */
	context: RuntimeContext;
	/** Whether a person is at a terminal, so a question can be asked. */
	terminal: boolean;
	/** Asks a yes or no; only called on a terminal without `--yes`. */
	ask?: (question: string) => Promise<boolean>;
	/** Asks which of several devices; only called on a terminal. */
	pick?: (devices: readonly NativeDevice[]) => Promise<NativeDevice | undefined>;
	/** Reads the config. Defaults to `loadConfig`. */
	load?: (cwd: string) => Promise<LoadedConfig>;
	/** Loads the `native` provider alone. Defaults to a loader over the config's `native` entry. */
	loader?: PluginLoader;
	/** Where the lines go. Defaults to the console. */
	print?: (line: string) => void;
}

/** How an `install` or `open` ended. */
export interface NativeCommandReport {
	/** `fail` sets a non-zero exit code; `skip` (declined, or cannot run here) does not. */
	status: "ok" | "fail" | "skip";
}
