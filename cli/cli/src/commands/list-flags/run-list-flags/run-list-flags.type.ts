import type { Logger } from "@theholocron/observability/core";

import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../../plugin/index.js";

export interface RunListFlagsInput {
	loaded: LoadedConfig;
	context: RuntimeContext;
	/** Only this app; every app that declares flags when absent. */
	app?: string;
	loader?: PluginLoader;
	print?: (line: string) => void;
	logger?: Logger;
}

export interface ListFlagsReport {
	/** `fail` when an app's flags could not be read, `skip` when there was nothing to list. */
	status: "ok" | "fail" | "skip";
	/** Why nothing was listed, when that is the case. */
	reason?: string;
}
