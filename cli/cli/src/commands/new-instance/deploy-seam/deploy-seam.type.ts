import type { runAppDeploy } from "../../app-deploy/index.js";
import type { parseAppEnv } from "../../app-env/index.js";
import type { buildApp } from "../../build-app/index.js";
import type { runDeploy, runDeployFromFiles } from "../../deploy/index.js";
import type { stageDeploy } from "../../deploy-stage/deploy-stage.js";
import type { loadAppSeam } from "../load-app-seam/load-app-seam.js";

/** The collaborators of {@link deploySeam}; each defaults to the real one. */
export interface DeploySeamDeps {
	loadApp: typeof loadAppSeam;
	parseAppEnv: typeof parseAppEnv;
	runAppDeploy: typeof runAppDeploy;
	buildApp: typeof buildApp;
	stageDeploy: typeof stageDeploy;
	runDeployFromFiles: typeof runDeployFromFiles;
	runDeploy: typeof runDeploy;
}
