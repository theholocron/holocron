import { errorMessage } from "@theholocron/misc-utils";

import { parseAppEnv } from "../../app-env/index.js";
import { runAppSync } from "../../app-sync/index.js";
import { resolveEnvironmentId, runSecretsSync } from "../../secrets-sync/index.js";
import { appRunOutcome } from "../app-run-outcome/app-run-outcome.js";
import { loadAppSeam } from "../load-app-seam/load-app-seam.js";
import type { InstanceOutcome, InstanceSetup } from "../run-new-instance/run-new-instance.type.js";
import type { InstanceSeamContext } from "../write-seams/write-seams.type.js";
import type { SyncSeamDeps } from "./sync-seam.type.js";

const REAL: SyncSeamDeps = {
	loadApp: loadAppSeam,
	parseAppEnv,
	runAppSync,
	resolveEnvironmentId,
	runSecretsSync,
};

/**
 * `sync <app> --env <target>` as a step (spec `tech-new-instance-command` step 6): the same `runAppSync()` the command
 * runs, over the app's own config, with its report taken as an outcome instead of an exit code. The allow-list of
 * `repo.secrets.deploy` applies as it always does. Never throws.
 */
export async function syncSeam(
	context: InstanceSeamContext,
	setup: InstanceSetup,
	deps: Partial<SyncSeamDeps> = {}
): Promise<InstanceOutcome> {
	const real = { ...REAL, ...deps };
	try {
		const loadedApp = await real.loadApp(context, setup.app);
		const { app } = loadedApp;
		const report = await real.runAppSync({
			app,
			env: real.parseAppEnv([setup.target]),
			load: async () => ({ loaded: loadedApp.loaded, context: loadedApp.context, loader: loadedApp.loader }),
			print: context.print,
			resolveEnvironment: (layer) => real.resolveEnvironmentId(layer, { repoRoot: app.dir }),
			syncSecrets: real.runSecretsSync,
		});
		return appRunOutcome(report);
	} catch (err) {
		return { status: "fail", message: errorMessage(err) };
	}
}
