import type { parseAppEnv } from "../../app-env/index.js";
import type { runAppSync } from "../../app-sync/index.js";
import type { resolveEnvironmentId, runSecretsSync } from "../../secrets-sync/index.js";
import type { loadAppSeam } from "../load-app-seam/load-app-seam.js";

/** The collaborators of {@link syncSeam}; each defaults to the real one. */
export interface SyncSeamDeps {
	loadApp: typeof loadAppSeam;
	parseAppEnv: typeof parseAppEnv;
	runAppSync: typeof runAppSync;
	resolveEnvironmentId: typeof resolveEnvironmentId;
	runSecretsSync: typeof runSecretsSync;
}
