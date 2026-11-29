import { loadConfig } from "../../../../config/index.js";
import { PluginLoader } from "../../../../plugin/index.js";
import { applyResolvedConfig } from "../../../apply-resolved-config/index.js";
import { defaultProviderTokens } from "../../../probe/probe-token/index.js";
import { resolveApp } from "../../../resolve-app/index.js";
import { resolveEnvironmentId } from "../../../secrets-sync/index.js";
import { instanceAppRows } from "../../instance-app-rows/instance-app-rows.js";
import { instanceSecretsRow } from "../../instance-secrets-row/instance-secrets-row.js";
import { webhookRow } from "../../webhook-row/webhook-row.js";
import type { ReadSeamPorts } from "../instance-seam-context/instance-seam-context.type.js";

/** The real ports of the read seams: the workspace, the config, the plugins and the network. */
export function createReadPorts(): ReadSeamPorts {
	return {
		resolveApp,
		loadConfig,
		applyResolvedConfig,
		resolveEnvironment: (layer, repoRoot, gitExec) => resolveEnvironmentId(layer, { repoRoot, gitExec }),
		makeLoader: (resolved, context) => new PluginLoader(resolved, context),
		providerTokens: (loaded) => defaultProviderTokens(loaded),
		webhookRow,
		instanceAppRows,
		instanceSecretsRow,
	};
}
