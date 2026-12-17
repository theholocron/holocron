import { errorMessage } from "@theholocron/misc-utils";

import { runAppDeploy } from "../../app-deploy/index.js";
import { parseAppEnv } from "../../app-env/index.js";
import { buildApp } from "../../build-app/index.js";
import { runDeploy, runDeployFromFiles } from "../../deploy/index.js";
import { stageDeploy } from "../../deploy-stage/deploy-stage.js";
import { appRunOutcome } from "../app-run-outcome/app-run-outcome.js";
import { loadAppSeam } from "../load-app-seam/load-app-seam.js";
import type { InstanceOutcome, InstanceSetup } from "../run-new-instance/run-new-instance.type.js";
import type { InstanceSeamContext } from "../write-seams/write-seams.type.js";
import type { DeploySeamDeps } from "./deploy-seam.type.js";

const REAL: DeploySeamDeps = {
	loadApp: loadAppSeam,
	parseAppEnv,
	runAppDeploy,
	buildApp,
	stageDeploy,
	runDeployFromFiles,
	runDeploy,
};

/**
 * `deploy <app> --env <target>` as a step (spec `tech-new-instance-command` step 6): the same `runAppDeploy()` the command
 * runs (domain check, build, stage, deploy), over the app's own config, with its report taken as an outcome instead of
 * an exit code. Never throws.
 */
export async function deploySeam(
	context: InstanceSeamContext,
	setup: InstanceSetup,
	deps: Partial<DeploySeamDeps> = {}
): Promise<InstanceOutcome> {
	const real = { ...REAL, ...deps };
	try {
		const loadedApp = await real.loadApp(context, setup.app);
		const report = await real.runAppDeploy({
			app: loadedApp.app,
			env: real.parseAppEnv([setup.target]),
			load: async () => ({ loaded: loadedApp.loaded, context: loadedApp.context, loader: loadedApp.loader }),
			print: context.print,
			build: real.buildApp,
			stage: real.stageDeploy,
			deployFiles: real.runDeployFromFiles,
			deployGit: real.runDeploy,
		});
		return appRunOutcome(report);
	} catch (err) {
		return { status: "fail", message: errorMessage(err) };
	}
}
