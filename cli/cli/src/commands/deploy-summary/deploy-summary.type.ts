import type { AppDeployReport } from "../app-deploy/index.js";

/** What became of one app in a `holocron deploy <app>...` run. */
export interface DeployAppResult {
	/** The app's name. */
	app: string;
	/** The app's report status; left out for an app the run never got to. */
	status?: AppDeployReport["status"];
}

/** Input to {@link summarizeDeploy}. */
export interface SummarizeDeployInput {
	/** Every app the run named, in order. */
	results: DeployAppResult[];
	/** The environments the run deployed to (`production`, `preview`). */
	targets: string[];
}
