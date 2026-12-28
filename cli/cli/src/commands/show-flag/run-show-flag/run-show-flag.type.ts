import type { Logger } from "@theholocron/observability/core";

import type { LoadedConfig } from "../../../config/index.js";
import type { PluginLoader, RuntimeContext } from "../../../plugin/index.js";

export interface RunShowFlagInput {
	loaded: LoadedConfig;
	context: RuntimeContext;
	app: string;
	key: string;
	loader?: PluginLoader;
	print?: (line: string) => void;
	logger?: Logger;
}

export interface ShowFlagReport {
	status: "ok" | "fail" | "skip";
	reason?: string;
}
