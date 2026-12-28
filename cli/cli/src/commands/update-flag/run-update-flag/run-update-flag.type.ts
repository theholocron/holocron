import type { Logger } from "@theholocron/observability/core";

import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../../plugin/index.js";

export interface RunUpdateFlagInput {
	loaded: LoadedConfig;
	context: RuntimeContext;
	app: string;
	key: string;
	/** The environment to change. */
	environment: string;
	/** The new value, as typed. */
	value: string;
	/** Skip the question for an environment that is not `production`. It never skips it for `production`. */
	yes?: boolean;
	/** Ask whether to go on. Absent when there is no terminal. */
	confirm?: (message: string) => Promise<boolean>;
	loader?: PluginLoader;
	print?: (line: string) => void;
	logger?: Logger;
}

export interface UpdateFlagReport {
	/** `unchanged` when the environment already serves the value; `cancelled` when the answer was no. */
	status: "ok" | "fail" | "dry-run" | "cancelled" | "unchanged" | "skip";
	message?: string;
}
